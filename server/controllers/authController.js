/**
 * ============================================================
 * FILE: server/controllers/authController.js
 * ============================================================
 *
 * WHAT IS THIS FILE?
 * This is the AUTH CONTROLLER — it contains all the logic for
 * authentication-related API routes.
 *
 * CONTROLLER vs ROUTE — what's the difference?
 * ┌─────────────────────────────────────────────────────────┐
 * │ authRoutes.js   → "When this URL is called, run THIS"   │
 * │ authController  → "THIS is the actual logic to run"     │
 * └─────────────────────────────────────────────────────────┘
 * This separation keeps route files clean and logic testable.
 *
 * FUNCTIONS IN THIS FILE:
 * 1. verifyOtp   — POST /api/auth/verify-otp
 * 2. getMe       — GET  /api/auth/me
 * 3. refreshToken— POST /api/auth/refresh
 * 4. logout      — POST /api/auth/logout
 *
 * THE FULL AUTH FLOW (read this before anything else):
 *
 * STEP 1: React frontend calls Firebase Phone Auth
 *         → Firebase sends OTP SMS to user's phone
 * STEP 2: User enters OTP in UI
 *         → Firebase verifies OTP → returns a "Firebase ID Token"
 *         (This token is a JWT issued by Google's Firebase servers)
 * STEP 3: Frontend sends this Firebase ID Token to our backend:
 *         POST /api/auth/verify-otp  { firebaseToken: "eyJhbG..." }
 * STEP 4: Our backend calls Firebase Admin SDK to verify the token
 *         → Gets the user's phone number from the decoded token
 * STEP 5: Backend looks up the phone in MongoDB:
 *         - Found? → Update lastLoginAt → return existing user
 *         - Not Found? → Create new user document in MongoDB
 * STEP 6: Backend creates its OWN JWT (RapidFix JWT)
 *         { userId, role, phone }  signed with our JWT_SECRET
 * STEP 7: Frontend receives our JWT → stores it → uses it for all future requests
 *
 * WHY TWO TOKENS? (Firebase Token + RapidFix JWT)
 * Firebase Token = Proof that the phone number is verified (Google's job)
 * RapidFix JWT   = Proof that you're logged into RapidFix (our job)
 * They serve different purposes. Firebase doesn't know about our app's
 * users, roles, or MongoDB. Our JWT carries that custom info.
 *
 * HOW TO READ THIS FILE:
 * 1. imports at top
 * 2. verifyOtp() — the most important function, read carefully
 * 3. getMe() — simple, just returns logged in user
 * 4. refreshToken() — issues new JWT when old one expires
 * 5. logout() — clears FCM token so no more push notifications
 * ============================================================
 */

const jwt = require('jsonwebtoken');
const { auth } = require('../config/firebase-admin'); // Firebase Admin Auth instance

// Both User and Mechanic models — we check both collections on login
// because both users and mechanics authenticate the same way (phone OTP)
const User     = require('../models/User');
const Mechanic = require('../models/Mechanic');

// ─────────────────────────────────────────────────────────────────────────────
// HELPER: Generate a RapidFix JWT
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Creates a JWT (JSON Web Token) containing the user's ID and role.
 *
 * WHAT IS A JWT?
 * A JWT is a digitally signed string in 3 parts: header.payload.signature
 * Anyone can READ the payload (it's just base64 encoded).
 * But no one can FORGE it without knowing the JWT_SECRET.
 *
 * Our JWT payload contains:
 * {
 *   id:    "64abc123..."    ← MongoDB document _id
 *   role:  "user"          ← "user", "mechanic", or "admin"
 *   phone: "+919876543210" ← for quick identification
 *   iat:   1723XXX         ← "issued at" timestamp (auto-added by jwt)
 *   exp:   1724XXX         ← "expires at" timestamp
 * }
 *
 * The authMiddleware reads this JWT from the Authorization header
 * on every protected request and re-attaches req.user.
 */
const generateToken = (id, role, phone) => {
  return jwt.sign(
    { id, role, phone },        // payload — data inside the token
    process.env.JWT_SECRET,     // secret key — used to sign + verify
    { expiresIn: '7d' }         // token valid for 7 days
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 1: verifyOtp
// ─────────────────────────────────────────────────────────────────────────────
/**
 * POST /api/auth/verify-otp
 *
 * REQUEST BODY:
 * {
 *   firebaseToken: "eyJhbGciOiJSUzI1NiIs...",  ← from Firebase client SDK
 *   role: "user",                                ← "user" or "mechanic"
 *   fcmToken: "fXxxxxxxxxxxx..."                 ← optional, for push notifications
 * }
 *
 * RESPONSE (success):
 * {
 *   success: true,
 *   token: "eyJhbGciOiJIUzI1NiIs...",  ← RapidFix JWT
 *   user: { _id, name, phone, role, isPhoneVerified }
 * }
 *
 * WHAT HAPPENS STEP BY STEP:
 * 1. Receive firebaseToken from request body
 * 2. Call Firebase Admin auth.verifyIdToken() — verifies Google's signature
 * 3. Extract phone number from decoded token
 * 4. Based on role param, search User or Mechanic collection
 * 5. If found → update last login + FCM token
 * 6. If not found → create new document (first-time registration)
 * 7. Generate RapidFix JWT
 * 8. Return token + user profile
 */
const verifyOtp = async (req, res, next) => {
  try {
    const { firebaseToken, role = 'user', fcmToken } = req.body;

    // ── Validation ───────────────────────────────────────────────────────────
    if (!firebaseToken) {
      return res.status(400).json({
        success: false,
        message: 'Firebase token is required',
      });
    }

    if (!['user', 'mechanic'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be either "user" or "mechanic"',
      });
    }

    // ── Step 1: Verify Firebase ID Token ─────────────────────────────────────
    // auth.verifyIdToken() contacts Firebase servers and checks:
    // - Is the token signed by Firebase? (not forged)
    // - Is the token expired? (tokens expire after 1 hour by default)
    // - Was the token revoked? (if user was deleted from Firebase)
    let decodedToken;
    try {
      decodedToken = await auth.verifyIdToken(firebaseToken);
    } catch (firebaseError) {
      // Firebase throws specific error codes
      // "auth/id-token-expired"   — user waited too long after OTP
      // "auth/invalid-id-token"   — token was tampered with
      // "auth/argument-error"     — token is not a valid JWT format
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired Firebase token. Please login again.',
        error: firebaseError.code,
      });
    }

    // Extract phone number from the decoded Firebase token
    // Firebase phone tokens always have the 'phone_number' claim
    // Example: "+919876543210" (E.164 international format)
    const phone = decodedToken.phone_number;
    const firebaseUID = decodedToken.uid; // Firebase user ID

    if (!phone) {
      return res.status(400).json({
        success: false,
        message: 'Phone number not found in Firebase token. Use phone authentication.',
      });
    }

    // ── Step 2: Find or Create user in MongoDB ────────────────────────────────
    let account;

    if (role === 'mechanic') {
      // MECHANIC FLOW
      // Mechanics are stored in the Mechanic collection, not User
      account = await Mechanic.findOne({ phone });

      if (account) {
        // Existing mechanic — update last login and FCM token
        account.firebaseUID  = firebaseUID;
        account.lastLoginAt  = new Date();
        if (fcmToken) account.fcmToken = fcmToken; // Update push notification token
        await account.save();
      } else {
        // New mechanic — create minimal document
        // Full registration (skills, documents etc.) happens in POST /api/mechanics/register
        // This just creates the account so they can login
        account = await Mechanic.create({
          phone,
          firebaseUID,
          fcmToken: fcmToken || '',
          // All other fields use their schema defaults:
          // verificationStatus: 'pending'
          // isVerified: false
          // isOnline: false
          // trustScore.overall: 0
          // etc.
        });
      }
    } else {
      // USER FLOW
      account = await User.findOne({ phone });

      if (account) {
        // Existing user — update login metadata
        account.firebaseUID      = firebaseUID;
        account.lastLoginAt      = new Date();
        account.isPhoneVerified  = true; // Firebase verified it
        await account.save();
      } else {
        // New user — create minimal document
        // Profile completion (name, vehicle etc.) happens in app onboarding
        account = await User.create({
          phone,
          firebaseUID,
          role: 'user',
          isPhoneVerified: true,
        });
      }
    }

    // ── Step 3: Issue RapidFix JWT ────────────────────────────────────────────
    const token = generateToken(account._id, account.role || role, phone);

    // ── Step 4: Send Response ─────────────────────────────────────────────────
    // Return the token and a safe subset of user data (never return passwords or secrets)
    res.status(200).json({
      success: true,
      message: account.name ? 'Login successful' : 'Account created successfully',
      token,
      user: {
        _id:             account._id,
        name:            account.name || null,
        phone:           account.phone,
        role:            account.role || role,
        isPhoneVerified: account.isPhoneVerified || true,
        // For mechanics, include verification status
        ...(role === 'mechanic' && {
          verificationStatus: account.verificationStatus,
          isVerified:         account.isVerified,
        }),
      },
    });

  } catch (error) {
    // Pass unexpected errors to Express error handler (errorHandler.js)
    // This prevents the server from crashing and returns a clean 500 response
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 2: getMe
// ─────────────────────────────────────────────────────────────────────────────
/**
 * GET /api/auth/me
 * Protected by: authMiddleware (JWT required)
 *
 * Returns the full profile of the currently logged-in user.
 * The authMiddleware already attached req.user from the JWT.
 * We just need to return it with fresh data from MongoDB.
 *
 * WHY FETCH FROM MONGO AGAIN if authMiddleware already has the user?
 * The JWT was issued 5 days ago. The user may have updated their
 * name, added a vehicle, completed profile since then.
 * MongoDB always has the freshest data.
 *
 * REQUEST: No body needed — just the JWT in Authorization header
 * RESPONSE: { success: true, user: { ...full profile... } }
 */
const getMe = async (req, res, next) => {
  try {
    // req.user is attached by authMiddleware
    // req.user.role tells us which collection to query
    const { id, role } = req.user;

    let account;

    if (role === 'mechanic') {
      // Fetch mechanic — exclude sensitive fields with .select('-field')
      // '-fcmToken' means "don't include fcmToken in the response"
      account = await Mechanic
        .findById(id)
        .select('-fcmToken -arrivalOtp');
    } else {
      account = await User
        .findById(id)
        .select('-firebaseUID'); // firebaseUID is internal — don't expose to client
    }

    if (!account) {
      return res.status(404).json({
        success: false,
        message: 'Account not found. It may have been deleted.',
      });
    }

    res.status(200).json({
      success: true,
      user: account,
    });

  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 3: refreshToken
// ─────────────────────────────────────────────────────────────────────────────
/**
 * POST /api/auth/refresh
 * Protected by: authMiddleware (valid but possibly expiring JWT required)
 *
 * WHEN IS THIS CALLED?
 * The axios interceptor in the frontend watches every API response.
 * If it sees a 401 "Token expired" error, it automatically calls
 * this endpoint with the old (but still valid) token to get a new one.
 *
 * After 7 days the token expires completely and the user must re-login via OTP.
 * This endpoint only works BEFORE the token expires (while it's still valid).
 *
 * FLOW:
 * - authMiddleware verifies old token → attaches req.user
 * - We generate a fresh 7-day token with same payload
 * - Return new token to frontend
 *
 * REQUEST: No body — just JWT in Authorization header
 * RESPONSE: { success: true, token: "new JWT..." }
 */
const refreshToken = async (req, res, next) => {
  try {
    const { id, role, phone } = req.user;

    // Issue a brand new JWT — resets the 7-day countdown
    const token = generateToken(id, role, phone);

    res.status(200).json({
      success: true,
      message: 'Token refreshed successfully',
      token,
    });

  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 4: logout
// ─────────────────────────────────────────────────────────────────────────────
/**
 * POST /api/auth/logout
 * Protected by: authMiddleware (JWT required)
 *
 * WHAT DOES LOGOUT DO IN A JWT SYSTEM?
 * JWTs are stateless — the server doesn't store them.
 * So "invalidating" a JWT is not straightforward.
 *
 * What we CAN do:
 * 1. Clear the FCM token → mechanic will no longer receive push notifications
 * 2. Frontend deletes the JWT from localStorage
 *
 * The JWT technically still works until expiry (7 days).
 * For production, a token blacklist (Redis) would be needed.
 * For our academic project, clearing FCM token is sufficient.
 *
 * REQUEST: No body needed
 * RESPONSE: { success: true, message: "Logged out" }
 */
const logout = async (req, res, next) => {
  try {
    const { id, role } = req.user;

    // Clear FCM token so push notifications stop going to this device
    // Important for mechanics — they shouldn't get job alerts after logging out
    if (role === 'mechanic') {
      await Mechanic.findByIdAndUpdate(id, { fcmToken: '' });
    }
    // For regular users, nothing special to clear server-side
    // The frontend will delete the JWT from localStorage

    res.status(200).json({
      success: true,
      message: 'Logged out successfully. Please delete your token on the client.',
    });

  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 5: getDevToken (Development & Automated Postman Runner)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * POST /api/auth/dev-token
 *
 * Generates an authentic RapidFix JWT for testing without requiring real SMS OTP.
 * Perfect for Postman Collection Runner, local development, and college project demos.
 *
 * Body: { role: "user" | "mechanic" | "admin" }
 */
const getDevToken = async (req, res, next) => {
  try {
    const { role = 'user' } = req.body;
    let account;

    if (role === 'mechanic') {
      account = await Mechanic.findOne();
    } else if (role === 'admin') {
      account = await User.findOne({ role: 'admin' });
      if (!account) {
        account = await User.create({
          phone: '+919999999999',
          role: 'admin',
          name: 'RapidFix Chief Administrator',
        });
      }
    } else {
      account = await User.findOne({ role: 'user' });
    }

    if (!account) {
      return res.status(404).json({
        success: false,
        message: `No existing ${role} account found in MongoDB to generate test token for.`,
      });
    }

    const token = generateToken(account._id.toString(), role, account.phone);

    return res.status(200).json({
      success: true,
      message: `Development JWT generated successfully for role '${role}'`,
      token,
      role,
      user: {
        _id: account._id,
        name: account.name || 'Test User',
        phone: account.phone,
        role,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT ALL CONTROLLERS
// ─────────────────────────────────────────────────────────────────────────────
/**
 * These are imported in authRoutes.js:
 *   const { verifyOtp, getMe, refreshToken, logout, getDevToken } = require('../controllers/authController');
 */
module.exports = {
  verifyOtp,
  getMe,
  refreshToken,
  logout,
  getDevToken,
};
