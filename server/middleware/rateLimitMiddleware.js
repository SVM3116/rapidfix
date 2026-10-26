/**
 * ============================================================
 * FILE: server/middleware/rateLimitMiddleware.js
 * ============================================================
 *
 * WHAT IS THIS FILE?
 * Rate limiting middleware using express-rate-limit.
 * Protects RapidFix API endpoints against brute-force attacks,
 * DoS floods, and abusive automated scraping.
 *
 * REAL-WORLD ANALOGY:
 * Like a turnstile at a metro station or an ATM withdrawal limit.
 * It lets normal passengers/customers pass smoothly, but if someone
 * tries to swipe 100 times in a minute, the gate locks them out.
 *
 * RATE LIMIT TIERS:
 * 1. apiLimiter   - General API limiter (100 req / 15 min per IP)
 * 2. authLimiter  - Sensitive Auth/OTP limiter (10 req / 15 min per IP)
 * 3. smsLimiter   - Emergency SMS trigger limiter (5 req / 10 min per IP)
 * ============================================================
 */

const rateLimit = require('express-rate-limit');

// ── General API Rate Limiter ──────────────────────────────────────────────────
// Applied to all /api/ endpoints to prevent server resource exhaustion
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes window
  max: process.env.NODE_ENV === 'development' ? 5000 : 100, // 5000 in dev so polling & tabs don't throttle; 100 in prod
  standardHeaders: true, // Return standard `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  skip: (req) => {
    // Skip rate limiting during automated test suites or on health check
    if (process.env.NODE_ENV === 'test' || req.path === '/health') return true;
    // Administrative command operations & live dispatch monitoring shouldn't be throttled
    if (req.originalUrl && req.originalUrl.includes('/api/admin')) return true;
    return false;
  },
  handler: (req, res, next, options) => {
    res.status(options.statusCode).json({
      success: false,
      message: 'Too many requests from this IP address. Please try again after 15 minutes.',
    });
  },
});

// ── Sensitive Auth / OTP Rate Limiter ─────────────────────────────────────────
// Applied to /api/auth/verify-otp to prevent brute-force OTP guessing
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes window
  max: process.env.NODE_ENV === 'development' ? 500 : 10, // 500 in dev, 10 in prod
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => process.env.NODE_ENV === 'test',
  handler: (req, res, next, options) => {
    res.status(options.statusCode).json({
      success: false,
      message: 'Too many authentication attempts from this IP. Please try again after 15 minutes.',
    });
  },
});

// ── Emergency Breakdown Request Rate Limiter ──────────────────────────────────
// Applied to POST /api/requests to prevent malicious dispatch flooding
const requestLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes window
  max: 5, // Limit each IP to 5 requests per 10 minutes
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => process.env.NODE_ENV === 'test',
  handler: (req, res, next, options) => {
    res.status(options.statusCode).json({
      success: false,
      message: 'Too many breakdown requests created from this IP. Please wait 10 minutes before submitting another request.',
    });
  },
});

module.exports = {
  apiLimiter,
  authLimiter,
  requestLimiter,
};

