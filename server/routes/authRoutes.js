/**
 * ============================================================
 * FILE: server/routes/authRoutes.js
 * ============================================================
 *
 * WHAT IS THIS FILE?
 * This file defines WHICH URLs exist and WHICH controller function
 * handles each URL. Think of it as a traffic director.
 *
 * URL → Controller function mapping:
 *
 * POST /api/auth/verify-otp  → authController.verifyOtp   (public — no JWT needed)
 * GET  /api/auth/me          → authController.getMe        (protected — JWT required)
 * POST /api/auth/refresh     → authController.refreshToken (protected — JWT required)
 * POST /api/auth/logout      → authController.logout       (protected — JWT required)
 *
 * HOW ROUTES WORK WITH server.js:
 * In server.js we register:
 *   app.use('/api/auth', require('./routes/authRoutes'));
 *
 * This means ALL routes defined here are prefixed with /api/auth
 * So router.post('/verify-otp', ...) becomes POST /api/auth/verify-otp
 *
 * PROTECTED vs PUBLIC routes:
 * Public   = No JWT required (anyone can call)
 * Protected = JWT required — the 'protect' middleware verifies it before the controller runs
 *
 * ============================================================
 */

const express = require('express');
const router  = express.Router(); // Create a mini Express app (router) for auth routes

// Controller functions — the actual logic lives here
const {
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
} = require('../controllers/authController');

// Auth middleware — verifies JWT before allowing access to protected routes
const { protect, protectRefresh } = require('../middleware/authMiddleware');
const { validateVerifyOtp } = require('../middleware/validationMiddleware');
const { authLimiter } = require('../middleware/rateLimitMiddleware');

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC ROUTES (no JWT required)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * POST /api/auth/verify-token
 * POST /api/auth/verify-otp
 *
 * The primary authentication and session exchange endpoint for RapidFix.
 * Called with the Firebase ID token after the user completes phone OTP verification.
 *
 * Both URL aliases (/verify-token and /verify-otp) are supported to ensure
 * seamless compatibility with frontend client services (authAPI.verifyToken)
 * and mobile/Postman integration suites.
 *
 * Protected against brute-force attacks via authLimiter (max 10 req / 15 min).
 *
 * Body: { firebaseToken, role, fcmToken, phone }
 * Response: { success, token, user }
 */
router.post('/verify-token', authLimiter, validateVerifyOtp, verifyOtp);
router.post('/verify-otp', authLimiter, validateVerifyOtp, verifyOtp);

/**
 * POST /api/auth/dev-token
 *
 * Development and Postman automation endpoint.
 * Returns an authentic JWT token for testing without phone OTP.
 * Restricted strictly to non-production environments with explicit ENABLE_DEV_TOKEN=true.
 * Body: { role: 'user' | 'mechanic' | 'admin' }
 */
if (process.env.NODE_ENV !== 'production' && process.env.ENABLE_DEV_TOKEN === 'true') {
  router.post('/dev-token', getDevToken);
}

/**
 * POST /api/auth/admin-login
 *
 * Dedicated security portal login for RapidFix platform administrators.
 * Authenticates using email and password.
 * Protected against brute-force attacks via authLimiter.
 *
 * Body: { email, password }
 * Response: { success, token, user }
 */
router.post('/admin-login', authLimiter, adminLogin);

// ─────────────────────────────────────────────────────────────────────────────
// PROTECTED ROUTES (JWT required — protect middleware runs first)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/auth/me
 *
 * Returns the currently logged-in user's full profile.
 * 'protect' middleware runs first: reads JWT → verifies → attaches req.user
 * Then getMe controller runs and uses req.user to fetch from MongoDB.
 *
 * Request: Authorization: Bearer <JWT>
 * Response: { success, user }
 */
router.get('/me', protect, getMe);

/**
 * POST /api/auth/refresh
 *
 * Issues a fresh 7-day JWT using the current (still valid) JWT.
 * Called automatically by the frontend axios interceptor when token is close to expiry.
 *
 * Request: Authorization: Bearer <JWT>
 * Response: { success, token }
 */
router.post('/refresh', protectRefresh, refreshToken);

/**
 * POST /api/auth/logout
 *
 * Clears FCM token so mechanics stop receiving push notifications.
 * The frontend should also delete the JWT from localStorage.
 *
 * Request: Authorization: Bearer <JWT>
 * Response: { success, message }
 */
router.post('/logout', protect, logout);

/**
 * PATCH /api/auth/profile
 * PUT   /api/auth/profile
 * 
 * Customer Profile Gate & identity update.
 * Request: Authorization: Bearer <JWT>
 * Body: { name, email, profilePhoto }
 * Response: { success, message, user }
 */
router.patch('/profile', protect, updateProfile);
router.put('/profile', protect, updateProfile);

/**
 * Saved Addresses API
 * GET    /api/auth/addresses
 * POST   /api/auth/addresses
 * DELETE /api/auth/addresses/:addressId
 */
router.get('/addresses', protect, getSavedAddresses);
router.post('/addresses', protect, addSavedAddress);
router.delete('/addresses/:addressId', protect, deleteSavedAddress);

/**
 * Saved Vehicles & Customer Garage API (Day 26 - Stitch Screen 7)
 * GET    /api/auth/vehicles
 * POST   /api/auth/vehicles
 * PATCH  /api/auth/vehicles/:vehicleId/default
 * DELETE /api/auth/vehicles/:vehicleId
 */
router.get('/vehicles', protect, getSavedVehicles);
router.post('/vehicles', protect, addSavedVehicle);
router.patch('/vehicles/:vehicleId/default', protect, setDefaultVehicle);
router.delete('/vehicles/:vehicleId', protect, deleteSavedVehicle);

/**
 * Personal Emergency Contacts API (Sprint 5 — Day 41+)
 * Maximum 2 contacts per customer. Primary contact handling and atomic concurrency control.
 * GET    /api/auth/emergency-contacts
 * POST   /api/auth/emergency-contacts
 * PUT    /api/auth/emergency-contacts/:contactId
 * PATCH  /api/auth/emergency-contacts/:contactId/primary
 * DELETE /api/auth/emergency-contacts/:contactId
 * PATCH  /api/auth/emergency-contacts/skip-onboarding
 */
router.get('/emergency-contacts', protect, getPersonalEmergencyContacts);
router.post('/emergency-contacts', protect, addPersonalEmergencyContact);
router.put('/emergency-contacts/:contactId', protect, updatePersonalEmergencyContact);
router.patch('/emergency-contacts/:contactId/primary', protect, setPrimaryPersonalEmergencyContact);
router.delete('/emergency-contacts/:contactId', protect, deletePersonalEmergencyContact);
router.patch('/emergency-contacts/skip-onboarding', protect, skipEmergencyOnboarding);

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT
// ─────────────────────────────────────────────────────────────────────────────
/**
 * This router is imported in server.js:
 *   app.use('/api/auth', require('./routes/authRoutes'));
 */
module.exports = router;
