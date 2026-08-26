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
const { protect } = require('../middleware/authMiddleware');
const { uploadMechanicDocs } = require('../middleware/uploadMiddleware');

// Import controller functions
const { register } = require('../controllers/mechanicController');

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
 * Middleware chain: protect → uploadMechanicDocs → register
 *
 * Body (text fields):
 *   name, skills, experienceYears, languagesSpoken, serviceCity,
 *   shopName, shopAddress, aadharNumber, panNumber, drivingLicenceNo,
 *   ownVehicleType, ownVehicleNumber, ownVehicleModel
 *
 * Files:
 *   aadhaar        — Aadhaar card photo (required)
 *   drivingLicence — Driving licence photo (required)
 *   vehicleRC      — Vehicle RC photo (optional)
 */
router.post('/register', protect, uploadMechanicDocs, register);

// ─────────────────────────────────────────────────────────────────────────────
// FUTURE ROUTES (will be added in later days)
// ─────────────────────────────────────────────────────────────────────────────
// router.put('/profile',   protect, updateProfile);     // Update profile info
// router.put('/location',  protect, updateLocation);    // Send GPS coordinates
// router.put('/online',    protect, goOnline);           // Toggle online status
// router.get('/nearby',    getNearbyMechanics);          // Day 8: Find nearby mechanics

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT
// ─────────────────────────────────────────────────────────────────────────────
/**
 * This router is imported in server.js:
 *   app.use('/api/mechanics', require('./routes/mechanicRoutes'));
 *
 * So router.post('/register') becomes: POST /api/mechanics/register
 */
module.exports = router;
