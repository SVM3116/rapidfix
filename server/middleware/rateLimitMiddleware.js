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

/**
 * Checks if request is coming from local development machine or test environment.
 * In production, development bypasses are strictly disabled and never trust client-supplied headers.
 */
const isLocalhostOrDev = (req) => {
  const isDevOrTest = !process.env.NODE_ENV || process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test';
  if (!isDevOrTest) {
    // In production, NEVER bypass rate limiting based on client-controlled headers or hostname!
    return false;
  }
  return true;
};

/**
 * Checks if the route is genuine high-frequency telemetry (e.g. mechanic GPS ping every 3 seconds)
 * or health check monitoring that should not consume standard API quota.
 */
const isRealtimeTelemetryRoute = (req) => {
  const url = req.originalUrl || req.url || '';
  // 1. Health check & favicon
  if (url === '/api/health' || req.path === '/health' || url.includes('/favicon.ico')) return true;
  // 2. High-frequency mechanic live GPS telemetry ping (sent every 3-5s by active mechanic device)
  if (req.method === 'PATCH' && (url.includes('/api/mechanics/location') || req.path.endsWith('/location'))) return true;
  return false;
};

// ── General API Rate Limiter ──────────────────────────────────────────────────
// Applied to general /api/ endpoints to prevent server resource exhaustion
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes window
  max: 2000, // Generous ceiling for general endpoints in production
  standardHeaders: true, // Return standard `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  skip: (req) => {
    // 1. Skip in development / test environments
    if (isLocalhostOrDev(req)) return true;
    // 2. Skip legitimate high-frequency telemetry (GPS updates, health check)
    if (isRealtimeTelemetryRoute(req)) return true;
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
// Applied to /api/auth/verify-otp to prevent automated brute-force OTP guessing
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes window
  max: 30, // 30 verification attempts per 15 min per public IP in production
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => isLocalhostOrDev(req),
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
  max: 30, // Limit each public IP to 30 requests per 10 minutes in production
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => isLocalhostOrDev(req),
  handler: (req, res, next, options) => {
    res.status(options.statusCode).json({
      success: false,
      message: 'Too many breakdown requests created from this IP. Please wait 10 minutes before submitting another request.',
    });
  },
});

// ── State Transition & Handshake PIN Rate Limiter ─────────────────────────────
// Applied to PATCH /api/requests/:id/status and dispatch claim to prevent PIN brute-forcing
const statusLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes window
  max: 120, // 120 status operations per 15 min per IP in production
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => isLocalhostOrDev(req),
  handler: (req, res, next, options) => {
    res.status(options.statusCode).json({
      success: false,
      message: 'Too many status update attempts from this IP. Please try again later.',
    });
  },
});

module.exports = {
  apiLimiter,
  authLimiter,
  requestLimiter,
  statusLimiter,
};


