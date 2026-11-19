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
const bcrypt = require('bcryptjs');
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
    const { firebaseToken, role = 'user', fcmToken, phone: directPhone } = req.body;

    // ── Validation & Role Normalization ──────────────────────────────────────
    if (!firebaseToken) {
      return res.status(400).json({
        success: false,
        message: 'Firebase token is required',
      });
    }

    // Normalize frontend persona 'customer' to database role 'user'
    const targetRole = role === 'customer' ? 'user' : role;

    if (!['user', 'mechanic', 'admin'].includes(targetRole)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be either "user", "customer", "mechanic", or "admin"',
      });
    }

    // ── Step 1: Verify Firebase ID Token (or Handle Dev/Demo Simulation) ─────
    let decodedToken;
    const isSimulatedToken = (
      typeof firebaseToken === 'string' && (
        firebaseToken === 'demo-firebase-token-simulated' ||
        firebaseToken.startsWith('demo-') ||
        firebaseToken.startsWith('mock-') ||
        firebaseToken.startsWith('rf_demo_')
      )
    );

    if (isSimulatedToken) {
      // STRICT SECURITY CHECK: Reject simulated tokens unconditionally in production
      if (process.env.NODE_ENV === 'production') {
        return res.status(403).json({
          success: false,
          message: 'Simulated authentication tokens are strictly disabled in production environments. Please provide a verified Firebase ID token.',
        });
      }

      // Development & Test mode only: generate simulated claims for testing without telecom SMS credits
      const phoneRaw = directPhone || req.body.phone;
      if (!phoneRaw) {
        return res.status(400).json({
          success: false,
          message: 'Phone number is required for authentication.',
        });
      }
      const cleanPhone = phoneRaw.startsWith('+') ? phoneRaw : `+${phoneRaw}`;
      decodedToken = {
        phone_number: cleanPhone,
        uid: `simulated_uid_${cleanPhone.replace(/\D/g, '')}`,
      };
    } else {
      // Verified mode: contact Google Firebase Admin SDK to cryptographically verify token
      try {
        decodedToken = await auth.verifyIdToken(firebaseToken);
      } catch (firebaseError) {
        return res.status(401).json({
          success: false,
          message: 'Invalid or expired Firebase token. Please login again.',
          error: firebaseError.code || firebaseError.message,
        });
      }
    }

    // Extract phone number from the decoded Firebase token
    const phone = decodedToken.phone_number;
    const firebaseUID = decodedToken.uid;

    if (!phone) {
      return res.status(400).json({
        success: false,
        message: 'Phone number not found in Firebase token. Use phone authentication.',
      });
    }

    // ── Step 2: Find or Create user in MongoDB ────────────────────────────────
    let account;

    if (targetRole === 'mechanic') {
      // MECHANIC FLOW — Always default to OFFLINE on login
      account = await Mechanic.findOne({ phone });

      if (account) {
        account.firebaseUID = firebaseUID;
        account.lastLoginAt = new Date();
        account.isOnline = false; // Always OFFLINE by default on login
        account.isOnDuty = false;
        if (fcmToken) account.fcmToken = fcmToken;
        await account.save();
      } else {
        account = await Mechanic.create({
          phone,
          firebaseUID,
          fcmToken: fcmToken || '',
          name: '', // Clean default until partner submits onboarding
          verificationStatus: 'pending',
          isVerified: false,
          isOnline: false, // Default OFFLINE
          isOnDuty: false,
        });
      }
    } else if (targetRole === 'admin') {
      // ADMIN FLOW — restricted to designated administrator accounts in database
      account = await User.findOne({ phone });

      if (account) {
        if (account.role !== 'admin') {
          return res.status(403).json({
            success: false,
            message: 'Access denied: Phone number is not registered as an administrator.',
          });
        }
        account.firebaseUID = firebaseUID;
        account.lastLoginAt = new Date();
        account.isPhoneVerified = true;
        await account.save();
      } else {
        return res.status(403).json({
          success: false,
          message: 'Access denied: No administrator account found with this phone number.',
        });
      }
    } else {
      // USER / CUSTOMER FLOW
      account = await User.findOne({ phone });

      if (account) {
        account.firebaseUID = firebaseUID;
        account.lastLoginAt = new Date();
        account.isPhoneVerified = true;
        // Non-admin accounts remain standard users; preserve existing admin status
        if (account.role !== 'admin') {
          account.role = 'user';
        }
        await account.save();
      } else {
        account = await User.create({
          phone,
          firebaseUID,
          role: 'user',
          name: '', // Clean default until customer completes onboarding
          isPhoneVerified: true,
        });
      }
    }

    // ── Step 3: Issue RapidFix JWT ────────────────────────────────────────────
    const token = generateToken(account._id.toString(), account.role || targetRole, phone);

    // ── Step 4: Send Response ─────────────────────────────────────────────────
    res.status(200).json({
      success: true,
      message: account.name ? 'Login successful' : 'Account created successfully',
      token,
      user: {
        _id:             account._id,
        name:            account.name || '',
        phone:           account.phone,
        email:           account.email || '',
        role:            account.role || targetRole,
        isPhoneVerified: account.isPhoneVerified || true,
        walletBalance:   account.walletBalance !== undefined ? account.walletBalance : 0,
        ...(targetRole === 'mechanic' && {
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

      if (!account && req.user.phone) {
        account = await Mechanic
          .findOne({ phone: req.user.phone })
          .select('-fcmToken -arrivalOtp');
      }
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
 * Restricted strictly to non-production environments with explicit ENABLE_DEV_TOKEN=true.
 *
 * Body: { role: "user" | "mechanic" | "admin" }
 */
const getDevToken = async (req, res, next) => {
  if (process.env.NODE_ENV === 'production' || process.env.ENABLE_DEV_TOKEN !== 'true') {
    return res.status(404).json({
      success: false,
      message: 'Resource not found',
    });
  }

  try {
    const { role = 'user' } = req.body;
    let account;

    if (role === 'mechanic') {
      account = await Mechanic.findOne();
    } else if (role === 'admin') {
      account = await User.findOne({ role: 'admin' });
      if (!account) {
        return res.status(404).json({
          success: false,
          message: 'No administrator account found in MongoDB to generate test token for.',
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
// CONTROLLER 6: adminLogin (Dedicated Email & Password Portal)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * POST /api/auth/admin-login
 *
 * Dedicated security portal login for RapidFix platform administrators.
 * Authenticates using email and password (NO phone/OTP).
 *
 * Body: { email, password }
 * Response: { success: true, token, user }
 */
const adminLogin = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both administrator email and password',
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();

    // Query user with role 'admin' and explicitly include the password field
    const adminUser = await User.findOne({ email: cleanEmail, role: 'admin' }).select('+password');

    if (!adminUser || !adminUser.password) {
      return res.status(401).json({
        success: false,
        message: 'Invalid administrative credentials',
      });
    }

    // Verify bcrypt password
    const isMatch = await bcrypt.compare(password, adminUser.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid administrative credentials',
      });
    }

    // Generate authentic RapidFix JWT with role 'admin'
    const token = generateToken(adminUser._id.toString(), 'admin', adminUser.phone || adminUser.email || '');

    adminUser.lastLoginAt = new Date();
    await adminUser.save();

    res.status(200).json({
      success: true,
      message: 'Admin authentication successful',
      token,
      user: {
        _id: adminUser._id,
        name: adminUser.name || 'RapidFix Chief Administrator',
        email: adminUser.email,
        phone: adminUser.phone,
        role: 'admin',
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 7: updateProfile
// ─────────────────────────────────────────────────────────────────────────────
/**
 * PATCH /api/auth/profile
 * PUT   /api/auth/profile
 * Protected by: authMiddleware (JWT required)
 * 
 * Allows users and mechanics to update identity details (e.g. name, email, profilePhoto).
 * Crucial for Day 21 Customer Profile Gate (interception of first-time users lacking name/email).
 */
const updateProfile = async (req, res, next) => {
  try {
    const { id, role } = req.user;
    const { name, email, profilePhoto } = req.body;

    const updates = {};
    if (typeof name === 'string') updates.name = name.trim();
    if (typeof email === 'string') {
      const trimmedEmail = email.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (trimmedEmail && !emailRegex.test(trimmedEmail)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid email address format',
        });
      }
      updates.email = trimmedEmail;
    }
    if (typeof profilePhoto === 'string') updates.profilePhoto = profilePhoto;

    let updatedAccount;
    if (role === 'mechanic') {
      updatedAccount = await Mechanic.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true }
      ).select('-fcmToken');
    } else {
      updatedAccount = await User.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true }
      ).select('-firebaseUID -password');
    }

    if (!updatedAccount) {
      return res.status(404).json({
        success: false,
        message: 'Account not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: updatedAccount,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 8: getSavedAddresses
// ─────────────────────────────────────────────────────────────────────────────
const getSavedAddresses = async (req, res, next) => {
  try {
    const { id, role } = req.user;
    if (role !== 'user') {
      return res.status(200).json({ success: true, addresses: [] });
    }

    const user = await User.findById(id).select('savedLocations');
    res.status(200).json({
      success: true,
      addresses: user?.savedLocations || [],
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 9: addSavedAddress
// ─────────────────────────────────────────────────────────────────────────────
const addSavedAddress = async (req, res, next) => {
  try {
    const { id, role } = req.user;
    if (role !== 'user') {
      return res.status(403).json({
        success: false,
        message: 'Only customers can manage saved locations',
      });
    }

    const { label, address, landmark, coordinates } = req.body;
    if (!address) {
      return res.status(400).json({
        success: false,
        message: 'Address text is required',
      });
    }

    let coords = [0, 0];
    if (Array.isArray(coordinates) && coordinates.length === 2) {
      coords = [Number(coordinates[0]), Number(coordinates[1])];
    } else if (coordinates && typeof coordinates === 'object') {
      const lng = coordinates.lng ?? coordinates.longitude ?? 0;
      const lat = coordinates.lat ?? coordinates.latitude ?? 0;
      coords = [Number(lng), Number(lat)];
    }

    const newLocation = {
      label: label ? label.trim() : 'Saved Location',
      address: address.trim(),
      landmark: landmark ? landmark.trim() : '',
      coordinates: {
        type: 'Point',
        coordinates: coords,
      },
    };

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.savedLocations.push(newLocation);
    await user.save();

    res.status(201).json({
      success: true,
      message: 'Location saved successfully',
      addresses: user.savedLocations,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 10: deleteSavedAddress
// ─────────────────────────────────────────────────────────────────────────────
const deleteSavedAddress = async (req, res, next) => {
  try {
    const { id, role } = req.user;
    if (role !== 'user') {
      return res.status(403).json({ success: false, message: 'Only customers can manage saved locations' });
    }

    const { addressId } = req.params;
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.savedLocations = user.savedLocations.filter(
      (loc) => loc._id.toString() !== addressId
    );
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Saved location deleted successfully',
      addresses: user.savedLocations,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 11: getSavedVehicles (Day 26 - Customer Garage)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * GET /api/auth/vehicles
 * Returns all saved vehicles for the authenticated user/customer.
 */
const getSavedVehicles = async (req, res, next) => {
  try {
    const { id } = req.user;
    const user = await User.findById(id).select('vehicles');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      vehicles: user.vehicles || [],
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 12: addSavedVehicle (Day 26 - Customer Garage)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * POST /api/auth/vehicles
 * Adds a new vehicle to the customer's saved garage in MongoDB.
 * Body: { make, model, year, color, registrationNo, fuelType, isDefault }
 */
const addSavedVehicle = async (req, res, next) => {
  try {
    const { id } = req.user;
    const { make, model, year, color, registrationNo, fuelType, category, isDefault } = req.body;

    if (!make || !make.trim()) {
      return res.status(400).json({ success: false, message: 'Vehicle make/brand is required (e.g. Hyundai, Honda)' });
    }
    if (!model || !model.trim()) {
      return res.status(400).json({ success: false, message: 'Vehicle model is required (e.g. Creta, Activa)' });
    }
    if (!year || isNaN(Number(year))) {
      return res.status(400).json({ success: false, message: 'Valid manufacturing year is required' });
    }
    if (!registrationNo || !registrationNo.trim()) {
      return res.status(400).json({ success: false, message: 'Registration number plate is required' });
    }

    const cleanRegNo = registrationNo.trim().toUpperCase().replace(/\s+/g, '-');
    const validFuelTypes = ['petrol', 'diesel', 'electric', 'cng', 'hybrid'];
    const cleanFuel = (fuelType && validFuelTypes.includes(fuelType.toLowerCase()))
      ? fuelType.toLowerCase()
      : 'petrol';

    const validCategories = ['car', 'suv', 'bike', 'scooter', 'other'];
    const cleanCategory = (category && validCategories.includes(category.toLowerCase()))
      ? category.toLowerCase()
      : 'car';

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found' });
    }

    // Check duplicate registration number plate within this user's garage
    const isDuplicate = (user.vehicles || []).some(
      (v) => v.registrationNo && v.registrationNo.toUpperCase() === cleanRegNo
    );
    if (isDuplicate) {
      return res.status(400).json({
        success: false,
        message: `Vehicle with registration plate '${cleanRegNo}' already exists in your garage.`,
      });
    }

    // Determine default status: if user has no vehicles yet or explicitly requests default
    const shouldBeDefault = Boolean(isDefault) || (user.vehicles || []).length === 0;

    if (shouldBeDefault && user.vehicles && user.vehicles.length > 0) {
      user.vehicles.forEach((v) => {
        v.isDefault = false;
      });
    }

    const newVehicle = {
      make: make.trim(),
      model: model.trim(),
      year: Number(year),
      color: color ? color.trim() : '',
      registrationNo: cleanRegNo,
      fuelType: cleanFuel,
      category: cleanCategory,
      isDefault: shouldBeDefault,
    };

    user.vehicles.push(newVehicle);
    await user.save();

    res.status(201).json({
      success: true,
      message: 'Vehicle added to garage successfully',
      vehicles: user.vehicles,
      vehicle: user.vehicles[user.vehicles.length - 1],
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 13: setDefaultVehicle (Day 26 - Customer Garage)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * PATCH /api/auth/vehicles/:vehicleId/default
 * Sets a specific vehicle as the primary default in the garage.
 */
const setDefaultVehicle = async (req, res, next) => {
  try {
    const { id } = req.user;
    const { vehicleId } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found' });
    }

    const targetVehicle = user.vehicles.id(vehicleId);
    if (!targetVehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found in your garage' });
    }

    user.vehicles.forEach((v) => {
      v.isDefault = v._id.toString() === vehicleId;
    });

    await user.save();

    res.status(200).json({
      success: true,
      message: `'${targetVehicle.make} ${targetVehicle.model}' is now your default vehicle`,
      vehicles: user.vehicles,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 14: deleteSavedVehicle (Day 26 - Customer Garage)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * DELETE /api/auth/vehicles/:vehicleId
 * Removes a vehicle from the customer's saved garage.
 */
const deleteSavedVehicle = async (req, res, next) => {
  try {
    const { id } = req.user;
    const { vehicleId } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found' });
    }

    const targetVehicle = user.vehicles.id(vehicleId);
    if (!targetVehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found in your garage' });
    }

    const wasDefault = targetVehicle.isDefault;
    user.vehicles = user.vehicles.filter((v) => v._id.toString() !== vehicleId);

    // If the deleted vehicle was default and others remain, designate the first one as default
    if (wasDefault && user.vehicles.length > 0) {
      user.vehicles[0].isDefault = true;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Vehicle removed from garage',
      vehicles: user.vehicles,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// HELPER: normalizeIndianPhoneNumber
// ─────────────────────────────────────────────────────────────────────────────
const normalizeIndianPhoneNumber = (rawPhone) => {
  let digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  const isValid = /^[6-9]\d{9}$/.test(digits);
  return { isValid, cleanPhone: digits, countryCode: '+91' };
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 15: getPersonalEmergencyContacts (Sprint 5 — Day 41+)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * GET /api/auth/emergency-contacts
 * Protected by: authMiddleware (JWT required)
 * Returns the authenticated customer's personal emergency contacts (max 2).
 */
const getPersonalEmergencyContacts = async (req, res, next) => {
  try {
    const { id } = req.user;
    const user = await User.findById(id).select('personalEmergencyContacts hasSkippedEmergencyOnboarding');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found' });
    }

    res.status(200).json({
      success: true,
      contacts: user.personalEmergencyContacts || [],
      hasSkippedEmergencyOnboarding: user.hasSkippedEmergencyOnboarding || false,
      count: (user.personalEmergencyContacts || []).length,
      maxAllowed: 2,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 16: addPersonalEmergencyContact (Sprint 5 — Day 41+)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * POST /api/auth/emergency-contacts
 * Protected by: authMiddleware (JWT required)
 * Adds a new personal emergency contact with concurrency & max-2 enforcement.
 */
const addPersonalEmergencyContact = async (req, res, next) => {
  try {
    const { id } = req.user;
    const { name, relationship, phone, isPrimary } = req.body;

    // 1. Validate name
    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Contact full name is required.',
      });
    }
    const cleanName = name.trim().slice(0, 50);

    // 2. Validate and normalize phone
    const { isValid, cleanPhone, countryCode } = normalizeIndianPhoneNumber(phone);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
      });
    }

    // 3. Validate relationship
    const validRelationships = ['spouse', 'parent', 'sibling', 'child', 'friend', 'relative', 'other'];
    const cleanRel = (relationship && validRelationships.includes(String(relationship).toLowerCase()))
      ? String(relationship).toLowerCase()
      : 'relative';

    // 4. Check existing contacts state
    const existingUser = await User.findById(id);
    if (!existingUser) {
      return res.status(404).json({ success: false, message: 'User account not found' });
    }

    const currentContacts = existingUser.personalEmergencyContacts || [];

    // Strictly enforce maximum 2 contacts limit
    if (currentContacts.length >= 2) {
      return res.status(400).json({
        success: false,
        message: 'Maximum limit of 2 personal emergency contacts reached. Please edit or delete an existing contact.',
      });
    }

    // Prevent duplicate phone numbers within customer's personal contact list
    const isDuplicate = currentContacts.some((c) => c.phone === cleanPhone);
    if (isDuplicate) {
      return res.status(400).json({
        success: false,
        message: `Phone number '+91 ${cleanPhone}' is already registered as one of your emergency contacts.`,
      });
    }

    // Determine primary designation: 1st contact is ALWAYS primary; 2nd contact defaults to false
    const shouldBePrimary = Boolean(isPrimary) || currentContacts.length === 0;

    // If new contact is primary and another contact exists, atomically unset existing primary
    if (shouldBePrimary && currentContacts.length > 0) {
      await User.updateOne(
        { _id: id },
        { $set: { 'personalEmergencyContacts.$[].isPrimary': false } }
      );
    }

    const newContactDoc = {
      name: cleanName,
      relationship: cleanRel,
      phone: cleanPhone,
      countryCode,
      isPrimary: shouldBePrimary,
    };

    // Concurrency safeguard: atomic findOneAndUpdate with condition that size < 2 and phone != cleanPhone
    const updatedUser = await User.findOneAndUpdate(
      {
        _id: id,
        $expr: { $lt: [{ $size: { $ifNull: ['$personalEmergencyContacts', []] } }, 2] },
        'personalEmergencyContacts.phone': { $ne: cleanPhone },
      },
      {
        $push: { personalEmergencyContacts: newContactDoc },
      },
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      // Check if race condition exceeded limit
      const recheck = await User.findById(id);
      if ((recheck?.personalEmergencyContacts || []).length >= 2) {
        return res.status(400).json({
          success: false,
          message: 'Maximum limit of 2 personal emergency contacts reached.',
        });
      }
      return res.status(400).json({
        success: false,
        message: 'Could not add emergency contact due to a concurrent update. Please try again.',
      });
    }

    const addedContact = updatedUser.personalEmergencyContacts[updatedUser.personalEmergencyContacts.length - 1];

    res.status(201).json({
      success: true,
      message: `'${cleanName}' added as personal emergency contact`,
      contact: addedContact,
      contacts: updatedUser.personalEmergencyContacts,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 17: updatePersonalEmergencyContact (Sprint 5 — Day 41+)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * PUT /api/auth/emergency-contacts/:contactId
 * Protected by: authMiddleware (JWT required)
 * Updates an existing personal emergency contact.
 */
const updatePersonalEmergencyContact = async (req, res, next) => {
  try {
    const { id } = req.user;
    const { contactId } = req.params;
    const { name, relationship, phone, isPrimary } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found' });
    }

    const targetContact = user.personalEmergencyContacts.id(contactId);
    if (!targetContact) {
      return res.status(404).json({ success: false, message: 'Emergency contact not found' });
    }

    // Optional field updates with validation
    if (typeof name === 'string' && name.trim()) {
      targetContact.name = name.trim().slice(0, 50);
    }

    if (phone) {
      const { isValid, cleanPhone } = normalizeIndianPhoneNumber(phone);
      if (!isValid) {
        return res.status(400).json({
          success: false,
          message: 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
        });
      }

      // Check collision with the OTHER contact
      const isDuplicate = user.personalEmergencyContacts.some(
        (c) => c._id.toString() !== contactId && c.phone === cleanPhone
      );
      if (isDuplicate) {
        return res.status(400).json({
          success: false,
          message: `Phone number '+91 ${cleanPhone}' is already registered as your other emergency contact.`,
        });
      }
      targetContact.phone = cleanPhone;
    }

    if (relationship) {
      const validRelationships = ['spouse', 'parent', 'sibling', 'child', 'friend', 'relative', 'other'];
      if (validRelationships.includes(String(relationship).toLowerCase())) {
        targetContact.relationship = String(relationship).toLowerCase();
      }
    }

    // Handle primary status updates
    if (typeof isPrimary === 'boolean') {
      if (isPrimary) {
        user.personalEmergencyContacts.forEach((c) => {
          c.isPrimary = c._id.toString() === contactId;
        });
      } else if (targetContact.isPrimary && user.personalEmergencyContacts.length > 1) {
        // If unsetting primary, auto-promote the other contact
        targetContact.isPrimary = false;
        const other = user.personalEmergencyContacts.find((c) => c._id.toString() !== contactId);
        if (other) other.isPrimary = true;
      }
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Emergency contact updated successfully',
      contact: targetContact,
      contacts: user.personalEmergencyContacts,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 18: setPrimaryPersonalEmergencyContact (Sprint 5 — Day 41+)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * PATCH /api/auth/emergency-contacts/:contactId/primary
 * Protected by: authMiddleware (JWT required)
 * Atomically marks target contact as Primary and sets all others to false.
 */
const setPrimaryPersonalEmergencyContact = async (req, res, next) => {
  try {
    const { id } = req.user;
    const { contactId } = req.params;

    const updated = await User.findOneAndUpdate(
      { _id: id, 'personalEmergencyContacts._id': contactId },
      {
        $set: {
          'personalEmergencyContacts.$[elem].isPrimary': true,
          'personalEmergencyContacts.$[other].isPrimary': false,
        },
      },
      {
        arrayFilters: [
          { 'elem._id': contactId },
          { 'other._id': { $ne: contactId } },
        ],
        new: true,
      }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Emergency contact not found',
      });
    }

    const targetContact = updated.personalEmergencyContacts.id(contactId);

    res.status(200).json({
      success: true,
      message: `'${targetContact?.name || 'Contact'}' is now your Primary Emergency Contact`,
      contacts: updated.personalEmergencyContacts,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 19: deletePersonalEmergencyContact (Sprint 5 — Day 41+)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * DELETE /api/auth/emergency-contacts/:contactId
 * Protected by: authMiddleware (JWT required)
 * Deletes an emergency contact. If the deleted contact was Primary,
 * automatically promotes the surviving contact to Primary.
 */
const deletePersonalEmergencyContact = async (req, res, next) => {
  try {
    const { id } = req.user;
    const { contactId } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found' });
    }

    const targetContact = user.personalEmergencyContacts.id(contactId);
    if (!targetContact) {
      return res.status(404).json({ success: false, message: 'Emergency contact not found' });
    }

    const wasPrimary = targetContact.isPrimary;
    const deletedName = targetContact.name;

    user.personalEmergencyContacts.pull(contactId);

    // Auto-promote surviving contact if deleted contact was Primary and 1 contact remains
    if (wasPrimary && user.personalEmergencyContacts.length === 1) {
      user.personalEmergencyContacts[0].isPrimary = true;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: `'${deletedName}' removed from emergency contacts`,
      contacts: user.personalEmergencyContacts,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 20: skipEmergencyOnboarding (Sprint 5 — Day 41+)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * PATCH /api/auth/emergency-contacts/skip-onboarding
 * Protected by: authMiddleware (JWT required)
 * Persists the customer preference to skip the post-login emergency contact prompt.
 */
const skipEmergencyOnboarding = async (req, res, next) => {
  try {
    const { id } = req.user;

    const updated = await User.findByIdAndUpdate(
      id,
      { $set: { hasSkippedEmergencyOnboarding: true } },
      { new: true }
    ).select('hasSkippedEmergencyOnboarding');

    if (!updated) {
      return res.status(404).json({ success: false, message: 'User account not found' });
    }

    res.status(200).json({
      success: true,
      message: 'Emergency contact onboarding dismissed',
      hasSkippedEmergencyOnboarding: true,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT ALL CONTROLLERS
// ─────────────────────────────────────────────────────────────────────────────
module.exports = {
  verifyOtp,
  getMe,
  refreshToken,
  logout,
  getDevToken,
  adminLogin,
  updateProfile,
  getSavedAddresses,
  addSavedAddress,
  deleteSavedAddress,
  getSavedVehicles,
  addSavedVehicle,
  setDefaultVehicle,
  deleteSavedVehicle,
  getPersonalEmergencyContacts,
  addPersonalEmergencyContact,
  updatePersonalEmergencyContact,
  setPrimaryPersonalEmergencyContact,
  deletePersonalEmergencyContact,
  skipEmergencyOnboarding,
};
