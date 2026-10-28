/**
 * ============================================================
 * FILE: server/middleware/validationMiddleware.js
 * ============================================================
 *
 * WHAT IS THIS FILE?
 * This is the CENTRAL INPUT VALIDATION & SANITIZATION ENGINE for RapidFix.
 * Built using express-validator to intercept, sanitize, and validate
 * incoming HTTP request bodies, query parameters, and route parameters.
 *
 * MODEL ALIGNMENT:
 * Every validation constraint in this file directly mirrors the Mongoose
 * schemas defined in server/models:
 * - User.js:           roles ['user', 'mechanic', 'admin']
 * - Mechanic.js:       skills enum, experience (0-50), radius (1-50 km), verification enums
 * - ServiceRequest.js: issueType enum, urgencyLevel enum, status lifecycle enum, OTP 4-digits
 * - TrustScore.js:     1-5 scale for 5D ratings, 500-char review cap
 *
 * HOW IT WORKS:
 * 1. Specific validation chain array runs (e.g. validateCreateRequest)
 * 2. express-validator checks every field and collects errors
 * 3. The `validate` interceptor checks `validationResult(req)`:
 *    - If errors exist -> stops immediately, returns 400 with clean error list
 *    - If no errors    -> calls next() to pass sanitized data to controller
 * ============================================================
 */

const { body, query, param, validationResult } = require('express-validator');

// ─────────────────────────────────────────────────────────────────────────────
// CORE INTERCEPTOR: validate
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Intercepts express-validator results.
 * Formats errors into a consistent, user-friendly JSON structure.
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.error(`[Validation Error] ${req.method} ${req.originalUrl}:`, errors.array());
    return res.status(400).json({
      success: false,
      message: 'Validation failed. Please correct the specified fields.',
      errors: errors.array().map((err) => ({
        field: err.path || err.param,
        message: err.msg,
      })),
    });
  }
  next();
};

// ─────────────────────────────────────────────────────────────────────────────
// MODULE 1: AUTH VALIDATORS
// ─────────────────────────────────────────────────────────────────────────────
const validateVerifyOtp = [
  body('firebaseToken')
    .trim()
    .notEmpty()
    .withMessage('Firebase ID token is required for authentication'),
  body('role')
    .optional({ nullable: true, checkFalsy: true })
    .customSanitizer((val) => (val === 'customer' ? 'user' : val))
    .isIn(['user', 'customer', 'mechanic', 'admin'])
    .withMessage("Role must be 'user', 'customer', 'mechanic', or 'admin'"),
  body('fcmToken')
    .optional({ nullable: true, checkFalsy: true })
    .isString()
    .trim(),
  body('phone')
    .optional({ nullable: true, checkFalsy: true })
    .isString()
    .trim(),
  validate,
];

// ─────────────────────────────────────────────────────────────────────────────
// MODULE 2: MECHANIC VALIDATORS
// ─────────────────────────────────────────────────────────────────────────────
const validateNearbyQuery = [
  query('lat')
    .notEmpty()
    .withMessage('Latitude (lat) query parameter is required')
    .isFloat({ min: -90, max: 90 })
    .withMessage('Latitude must be a valid float between -90 and 90 degrees'),
  query('lng')
    .notEmpty()
    .withMessage('Longitude (lng) query parameter is required')
    .isFloat({ min: -180, max: 180 })
    .withMessage('Longitude must be a valid float between -180 and 180 degrees'),
  query('radius')
    .optional()
    .isFloat({ min: 1, max: 50 })
    .withMessage('Search radius must be between 1 and 50 kilometers'),
  query('skill')
    .optional()
    .trim()
    .isString(),
  validate,
];

const validateRouteEtaQuery = [
  query('originLat')
    .notEmpty()
    .withMessage('Origin latitude (originLat) is required')
    .isFloat({ min: -90, max: 90 })
    .withMessage('originLat must be a valid float between -90 and 90 degrees'),
  query('originLng')
    .notEmpty()
    .withMessage('Origin longitude (originLng) is required')
    .isFloat({ min: -180, max: 180 })
    .withMessage('originLng must be a valid float between -180 and 180 degrees'),
  query('destLat')
    .notEmpty()
    .withMessage('Destination latitude (destLat) is required')
    .isFloat({ min: -90, max: 90 })
    .withMessage('destLat must be a valid float between -90 and 90 degrees'),
  query('destLng')
    .notEmpty()
    .withMessage('Destination longitude (destLng) is required')
    .isFloat({ min: -180, max: 180 })
    .withMessage('destLng must be a valid float between -180 and 180 degrees'),
  validate,
];

const validateMechanicRegister = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Mechanic full name is required')
    .isLength({ max: 50 })
    .withMessage('Name cannot exceed 50 characters'),
  body('skills')
    .notEmpty()
    .withMessage('At least one mechanical skill is required'),
  body('experienceYears')
    .optional({ checkFalsy: true })
    .isInt({ min: 0, max: 75 })
    .withMessage('Experience years must be an integer between 0 and 75'),
  body('serviceRadius')
    .optional({ checkFalsy: true })
    .isInt({ min: 1, max: 50 })
    .withMessage('Service radius must be an integer between 1 and 50 km'),
  body('aadharNumber')
    .optional({ checkFalsy: true })
    .customSanitizer(val => (val ? val.replace(/[\s-]/g, '') : ''))
    .custom(val => {
      if (!val) return true;
      return /^\d{12}$/.test(val);
    })
    .withMessage('Aadhaar number must be a 12-digit number'),
  body('panNumber')
    .optional({ checkFalsy: true })
    .customSanitizer(val => (val ? val.replace(/[\s-]/g, '').toUpperCase() : ''))
    .custom(val => {
      if (!val) return true;
      return /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(val);
    })
    .withMessage('PAN must follow the standard 10-character Indian format (e.g. ABCDE1234F)'),
  validate,
];

// ─────────────────────────────────────────────────────────────────────────────
// MODULE 3: SERVICE REQUEST VALIDATORS
// ─────────────────────────────────────────────────────────────────────────────
const SUPPORTED_ISSUE_TYPES = [
  'puncture_repair',
  'battery_jumpstart',
  'battery_replacement',
  'fuel_delivery',
  'engine_repair',
  'towing',
  'overheating',
  'key_unlock',
  'electrical_repair',
  'other',
];

const validateCreateRequest = [
  body('latitude')
    .notEmpty()
    .withMessage('Latitude is required')
    .isFloat({ min: -90, max: 90 })
    .withMessage('Latitude must be a valid number between -90 and 90'),
  body('longitude')
    .notEmpty()
    .withMessage('Longitude is required')
    .isFloat({ min: -180, max: 180 })
    .withMessage('Longitude must be a valid number between -180 and 180'),
  body('issueType')
    .trim()
    .notEmpty()
    .withMessage('Issue type is required')
    .isIn(SUPPORTED_ISSUE_TYPES)
    .withMessage(`Invalid issue type. Must be one of: ${SUPPORTED_ISSUE_TYPES.join(', ')}`),
  body('urgencyLevel')
    .optional()
    .isIn(['low', 'medium', 'high', 'critical', 'urgent'])
    .withMessage("Urgency level must be 'low', 'medium', 'high', 'critical', or 'urgent'"),
  body('issueDescription')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Issue description cannot exceed 500 characters'),
  body('address')
    .optional()
    .isString()
    .trim(),
  body('landmark')
    .optional()
    .isString()
    .trim(),
  body('mechanicId')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage('Invalid mechanic ID format'),
  validate,
];

const validateUpdateStatus = [
  (req, res, next) => {
    if (!req.body.otp && req.body.arrivalOtp) {
      req.body.otp = req.body.arrivalOtp;
    }
    next();
  },
  param('id')
    .isMongoId()
    .withMessage('Invalid service request ID format'),
  body('status')
    .trim()
    .notEmpty()
    .withMessage('Status is required')
    .isIn(['accepted', 'en_route', 'arrived', 'in_progress', 'payment_pending', 'completed', 'cancelled'])
    .withMessage("Status must be one of: 'accepted', 'en_route', 'arrived', 'in_progress', 'payment_pending', 'completed', 'cancelled'"),
  body('otp')
    .optional()
    .isString()
    .trim()
    .matches(/^\d{4}$/)
    .withMessage('Arrival OTP must be exactly 4 digits'),
  validate,
];

const validateRateRequest = [
  param('id')
    .isMongoId()
    .withMessage('Invalid service request ID format'),
  body('rating')
    .custom((value, { req }) => {
      const target = Number(value || req.body.overallRating);
      if (!target || isNaN(target) || target < 1 || target > 5 || !Number.isInteger(target)) {
        throw new Error('Overall rating is required and must be an integer between 1 and 5');
      }
      return true;
    }),
  body('punctuality')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Punctuality rating must be an integer between 1 and 5'),
  body('professionalism')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Professionalism rating must be an integer between 1 and 5'),
  body('workQuality')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Work quality rating must be an integer between 1 and 5'),
  body('fairPricing')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Fair pricing rating must be an integer between 1 and 5'),
  body('comment')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Review comment cannot exceed 500 characters'),
  body('tip')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Tip must be a non-negative number'),
  validate,
];

// ─────────────────────────────────────────────────────────────────────────────
// MODULE 4: ADMIN VALIDATORS
// ─────────────────────────────────────────────────────────────────────────────
const validateVerifyMechanic = [
  (req, res, next) => {
    if (!req.body.status && typeof req.body.isApproved === 'boolean') {
      req.body.status = req.body.isApproved ? 'approved' : 'rejected';
    }
    if (!req.body.note && req.body.rejectionReason) {
      req.body.note = req.body.rejectionReason;
    }
    next();
  },
  param('id')
    .isMongoId()
    .withMessage('Invalid mechanic ID format'),
  body('status')
    .trim()
    .notEmpty()
    .withMessage('Status is required')
    .isIn(['approved', 'rejected', 'suspended'])
    .withMessage("Status must be one of: 'approved', 'rejected', 'suspended'"),
  validate,
];

// ─────────────────────────────────────────────────────────────────────────────
// MODULE 5: MECHANIC PROFILE & LIVE TRACKING VALIDATORS (Day 14)
// ─────────────────────────────────────────────────────────────────────────────
const validateMechanicLocation = [
  (req, res, next) => {
    if (Array.isArray(req.body.coordinates) && req.body.coordinates.length === 2) {
      if (req.body.lng === undefined) req.body.lng = req.body.coordinates[0];
      if (req.body.lat === undefined) req.body.lat = req.body.coordinates[1];
    }
    next();
  },
  body('lat')
    .notEmpty()
    .withMessage('Latitude (lat) is required')
    .isFloat({ min: -90, max: 90 })
    .withMessage('Latitude must be a valid number between -90 and 90'),
  body('lng')
    .notEmpty()
    .withMessage('Longitude (lng) is required')
    .isFloat({ min: -180, max: 180 })
    .withMessage('Longitude must be a valid number between -180 and 180'),
  validate,
];

const validateMechanicStatus = [
  (req, res, next) => {
    if (req.body.isOnline === undefined && req.body.status !== undefined) {
      if (typeof req.body.status === 'boolean') {
        req.body.isOnline = req.body.status;
      } else if (typeof req.body.status === 'string') {
        req.body.isOnline = req.body.status.toLowerCase() === 'online';
      }
    }
    next();
  },
  body('isOnline')
    .optional()
    .custom((val) => {
      if (typeof val === 'boolean' || val === 'true' || val === 'false') {
        return true;
      }
      throw new Error('isOnline must be a boolean (true or false)');
    }),
  validate,
];

const validateConfirmPayment = [
  param('id')
    .isMongoId()
    .withMessage('Invalid service request ID format'),
  body('paymentMethod')
    .trim()
    .notEmpty()
    .withMessage('Payment method is required')
    .isIn(['cash', 'upi'])
    .withMessage("Payment method must be 'cash' or 'upi'"),
  validate,
];

module.exports = {
  validate,
  validateVerifyOtp,
  validateNearbyQuery,
  validateRouteEtaQuery,
  validateMechanicRegister,
  validateCreateRequest,
  validateUpdateStatus,
  validateConfirmPayment,
  validateRateRequest,
  validateVerifyMechanic,
  validateMechanicLocation,
  validateMechanicStatus,
};
