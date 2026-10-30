/**
 * ============================================================
 * FILE: server/routes/mechanicRoutes.js
 * ============================================================
 *
 * WHAT IS THIS FILE?
 * This defines all the URL endpoints for mechanic operations.
 * Like authRoutes.js maps /api/auth/* URLs to auth functions,
 * this file maps /api/mechanics/* URLs to mechanic functions.
 *
 * HOW ROUTES WORK (RECAP):
 *   1. server.js says: app.use('/api/mechanics', mechanicRoutes)
 *   2. This file says: router.post('/register', ...)
 *   3. Combined URL: POST /api/mechanics/register
 *
 * MIDDLEWARE CHAIN:
 *   For POST /register, the request goes through 3 steps:
 *
 *   Step 1: protect (authMiddleware.js)
 *           → Checks JWT token → attaches req.user = { id, role, phone }
 *
 *   Step 2: uploadMechanicDocs (uploadMiddleware.js)
 *           → Parses multipart form data → saves files to server/uploads/
 *           → Attaches req.files = { aadhaar: [...], drivingLicence: [...] }
 *           → Attaches req.body = { name, skills, ... }
 *
 *   Step 3: register (mechanicController.js)
 *           → Reads req.user, req.body, req.files
 *           → Updates mechanic document in MongoDB
 *           → Returns success response
 *
 * DAY 7 SCOPE:
 * Only POST /register is implemented today.
 * More routes will be added in later days.
 * ============================================================
 */

const express = require('express');
const router = express.Router();

// Import middleware
const { protect, authorize } = require('../middleware/authMiddleware');
const { uploadMechanicDocs } = require('../middleware/uploadMiddleware');
const {
  validateNearbyQuery,
  validateRouteEtaQuery,
  validateMechanicRegister,
  validateMechanicLocation,
  validateMechanicStatus,
} = require('../middleware/validationMiddleware');

// Import controller functions
const {
  register,
  getNearbyMechanics,
  getMechanicById,
  updateLocation,
  updateStatus,
  getMechanicDashboard,
  getMechanicEarningsLedger,
  getRouteEta,
  updateFCMToken,
} = require('../controllers/mechanicController');

// ─────────────────────────────────────────────────────────────────────────────
// ROUTE: POST /api/mechanics/register
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Mechanic Registration
 *
 * Flow:
 *   1. Mechanic logs in via OTP → gets JWT (Day 6)
 *   2. Mechanic fills registration form in the app
 *   3. App sends form + document photos to this endpoint
 *   4. Server validates, saves files locally, updates MongoDB
 *   5. Returns "pending admin verification"
 *
 * Content-Type: multipart/form-data
 *   (because it has both text fields and file uploads)
 *
 * Auth: JWT required (must be logged in)
 *
 * Middleware chain: protect → uploadMechanicDocs → validateMechanicRegister → register
 *
 * Body (text fields):
 *   name, skills, experienceYears, languagesSpoken,
 *   shopName, shopAddress, aadharNumber, panNumber, drivingLicenceNo,
 *   ownVehicleTypes, ownVehicleNumber, ownVehicleModel
 *
 * Files:
 *   aadhaar        — Aadhaar card photo (required)
 *   drivingLicence — Driving licence photo (required)
 *   vehicleRC      — Vehicle RC photo (optional)
 */
router.post('/register', protect, uploadMechanicDocs, validateMechanicRegister, register);

// ─────────────────────────────────────────────────────────────────────────────
// ROUTE: GET /api/mechanics/nearby (Day 8)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Find Nearby Mechanics
 *
 * Flow:
 *   1. User's vehicle breaks down → app gets GPS coordinates
 *   2. App sends lat/lng to this endpoint
 *   3. MongoDB geospatial query finds nearby verified mechanics
 *   4. Returns list sorted by distance (closest first)
 *
 * Auth: JWT required (user must be logged in)
 *
 * Query Parameters:
 *   lat    — User's latitude (required)
 *   lng    — User's longitude (required)
 *   radius — Search radius in km (optional, default: 5, max: 50)
 *   skill  — Filter by skill type (optional, e.g. "puncture_repair")
 *
 * Example: GET /api/mechanics/nearby?lat=12.9352&lng=77.6245&radius=5
 */
router.get('/nearby', protect, validateNearbyQuery, getNearbyMechanics);

// ─────────────────────────────────────────────────────────────────────────────
// ROUTE: GET /api/mechanics/route-eta
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Real Road-Route Driving ETA & Distance Calculation
 * Calculates travel time along actual roads using Google Directions API.
 * Query Parameters:
 *   originLat  - Mechanic latitude (required)
 *   originLng  - Mechanic longitude (required)
 *   destLat    - Customer latitude (required)
 *   destLng    - Customer longitude (required)
 * Example: GET /api/mechanics/route-eta?originLat=12.9352&originLng=77.6245&destLat=12.9716&destLng=77.5946
 */
router.get('/route-eta', protect, validateRouteEtaQuery, getRouteEta);

// ─────────────────────────────────────────────────────────────────────────────
// ROUTE: PATCH /api/mechanics/location (Day 14)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Update Mechanic Real-Time GPS Location
 * Updates coordinates as GeoJSON Point [lng, lat] and records timestamp.
 * Broadcasts location updates via Socket.IO for live user map tracking.
 */
router.patch('/location', protect, validateMechanicLocation, updateLocation);

// ─────────────────────────────────────────────────────────────────────────────
// ROUTE: PATCH /api/mechanics/status (Day 14)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Toggle Mechanic Online / Offline Duty Status
 * Controls whether mechanic is available to receive nearby breakdown alerts.
 * Enforces admin verification check before allowing a mechanic to go online.
 */
router.patch('/status', protect, validateMechanicStatus, updateStatus);

// ─────────────────────────────────────────────────────────────────────────────
// ROUTE: PATCH /api/mechanics/fcm-token (Day 42 + Day 43)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Update FCM push notification token for authenticated mechanic partner.
 * Enables push alerts for incoming roadside dispatch requests.
 */
router.patch('/fcm-token', protect, authorize('mechanic'), updateFCMToken);

// ─────────────────────────────────────────────────────────────────────────────
// ROUTE: GET /api/mechanics/dashboard (Day 23)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Get Authenticated Mechanic Dashboard Summary & Real-Time Stats
 * Fetches today's earnings, completed jobs, trust score, demand hotspot, and recent jobs.
 */
router.get('/dashboard', protect, getMechanicDashboard);

// ─────────────────────────────────────────────────────────────────────────────
// ROUTE: GET /api/mechanics/earnings (Day 26 - Stitch Screen 13)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Get Authenticated Mechanic Earnings & Performance Ledger
 * Scoped strictly to authenticated mechanic partner.
 * Returns 7-day daily earnings bar chart, performance breakdown, and weekly settlements.
 */
router.get('/earnings', protect, getMechanicEarningsLedger);

// ─────────────────────────────────────────────────────────────────────────────
// ROUTE: GET /api/mechanics/:id (Day 14)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Get Public Mechanic Profile & Trust Score Badge
 * Fetches mechanic's workshop details, ratings, reviews, and trust tier badge.
 * Excludes sensitive personal identification and financial documents.
 */
router.get('/:id', protect, getMechanicById);

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT
// ─────────────────────────────────────────────────────────────────────────────
/**
 * This router is imported in server.js:
 *   app.use('/api/mechanics', require('./routes/mechanicRoutes'));
 *
 * So router.post('/register') becomes: POST /api/mechanics/register
 *    router.get('/nearby')    becomes: GET  /api/mechanics/nearby
 */
module.exports = router;
