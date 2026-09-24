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
} = require('../controllers/authController');

// Auth middleware — verifies JWT before allowing access to protected routes
const { protect, protectRefresh } = require('../middleware/authMiddleware');
const { validateVerifyOtp } = require('../middleware/validationMiddleware');
const { authLimiter } = require('../middleware/rateLimitMiddleware');

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC ROUTES (no JWT required)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * POST /api/auth/verify-otp
 *
 * The main login/register endpoint.
 * Called with the Firebase ID token after user completes phone OTP.
 *
 * Protected against brute-force attacks via authLimiter (max 10 req / 15 min).
 *
 * Body: { firebaseToken, role, fcmToken }
 * Response: { success, token, user }
 */
router.post('/verify-otp', authLimiter, validateVerifyOtp, verifyOtp);

/**
 * POST /api/auth/dev-token
 *
 * Development and Postman automation endpoint.
 * Returns an authentic JWT token for testing without phone OTP.
 * Body: { role: 'user' | 'mechanic' | 'admin' }
 */
router.post('/dev-token', getDevToken);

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

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT
// ─────────────────────────────────────────────────────────────────────────────
/**
 * This router is imported in server.js:
 *   app.use('/api/auth', require('./routes/authRoutes'));
 */
module.exports = router;
