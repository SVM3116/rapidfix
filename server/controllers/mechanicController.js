/**
 * ============================================================
 * FILE: server/controllers/mechanicController.js
 * ============================================================
 *
 * WHAT IS THIS FILE?
 * This is the MECHANIC CONTROLLER — it contains all the logic
 * for mechanic-related API routes.
 *
 * WHY IS THIS SEPARATE FROM authController?
 * authController handles LOGIN (OTP verify, JWT).
 * mechanicController handles MECHANIC-SPECIFIC operations:
 * - Registration (filling profile + uploading documents)
 * - Profile updates
 * - Location updates
 * - Going online/offline
 *
 * DAY 7 SCOPE:
 * Only the register function is implemented today.
 * Other functions (updateProfile, updateLocation, etc.) will be
 * added in later days.
 *
 * HOW IT WORKS:
 * 1. Mechanic logs in via OTP (Day 6) → gets JWT + blank profile
 * 2. Mechanic fills registration form + uploads ID documents
 * 3. This controller receives the form + files
 * 4. Files are saved to server/uploads/ via Multer (Day 4)
 * 5. Mechanic document in MongoDB is updated with all details
 * 6. verificationStatus stays 'pending' until admin approves (Day 11)
 *
 * FILE STORAGE NOTE:
 * Documents are stored LOCALLY in server/uploads/ during development.
 * Firebase Storage (cloud) will be added on Day 52 when Blaze billing
 * is enabled. This was decided on Day 4 — see SESSION_NOTES.md.
 * ============================================================
 */

const Mechanic = require('../models/Mechanic');
const ServiceRequest = require('../models/ServiceRequest');
const logger = require('../config/logger');
const storageService = require('../services/storageService');

// ─────────────────────────────────────────────────────────────────────────────
// REGISTER MECHANIC
// ─────────────────────────────────────────────────────────────────────────────
/**
 * POST /api/mechanics/register
 *
 * WHEN IS THIS CALLED?
 * After OTP login (Day 6), the mechanic sees a registration form.
 * They fill in their details and upload identity documents.
 * When they press "Submit", this function runs.
 *
 * PREREQUISITES:
 * - Mechanic must be logged in (JWT required via protect middleware)
 * - Mechanic document already exists in MongoDB (created during OTP login)
 * - Files are parsed by uploadMechanicDocs middleware BEFORE this runs
 *
 * REQUEST FORMAT:
 * Content-Type: multipart/form-data (because it has files + text)
 *
 * BODY FIELDS (text):
 *   name             — "Raju Kumar" (required)
 *   skills           — "puncture_repair,battery_jumpstart" (comma-separated, required)
 *   experienceYears  — "5" (optional, default 0)
 *   languagesSpoken  — "Kannada,Hindi,English" (comma-separated, optional)
 *   shopName         — "Shiva Auto Works" (optional)
 *   shopAddress      — "MG Road, Bengaluru" (optional)
 *   aadharNumber     — "123456789012" (optional)
 *   panNumber        — "ABCDE1234F" (optional)
 *   drivingLicenceNo — "KA0120200001234" (optional)
 *   ownVehicleTypes  — "bike,scooter" (comma-separated, optional)
 *   ownVehicleNumber — "KA-01-AB-1234" (optional)
 *   ownVehicleModel  — "Honda Activa" (optional)
 *
 * FILE FIELDS (images):
 *   aadhaar        — Aadhaar card photo (required)
 *   drivingLicence — Driving licence photo (required)
 *   vehicleRC      — Vehicle RC photo (optional)
 *
 * RESPONSE:
 *   201 — { success: true, message, mechanic: { ...updatedProfile } }
 *   400 — Missing required fields or already registered
 *   404 — Mechanic account not found (didn't login via OTP first)
 *   500 — Server error
 */
const register = async (req, res, next) => {
  try {
    // ── Step 1: Get mechanic ID from JWT (set by protect middleware) ──────
    const mechanicId = req.user.id;

    // ── Step 2: Find the mechanic document in MongoDB ────────────────────
    // This document was created during OTP login (Day 6 — verifyOtp)
    // At this point it only has: phone, firebaseUID, role='mechanic'
    const mechanic = await Mechanic.findById(mechanicId);

    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: 'Mechanic account not found. Please login with OTP first.',
      });
    }

    // ── Step 3: Check registration status (idempotent / re-registration) ─
    const isAlreadyRegistered = Boolean(mechanic.name && mechanic.documents && mechanic.documents.length > 0);

    // ── Step 4: Read text fields from form body ──────────────────────────
    const {
      name,
      skills,
      experienceYears,
      languagesSpoken,
      shopName,
      shopAddress,
      aadharNumber,
      panNumber,
      drivingLicenceNo,
      ownVehicleType,
      ownVehicleTypes,
      ownVehicleNumber,
      ownVehicleModel,
    } = req.body;

    // ── Step 5: Validate required fields ─────────────────────────────────
    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Name is required.',
      });
    }

    if (!skills) {
      return res.status(400).json({
        success: false,
        message: 'At least one skill is required. Send as comma-separated: "puncture_repair,battery_jumpstart"',
      });
    }

    // ── Step 6: Parse skills and languages (sent as comma-separated strings) ─
    const skillsArray = typeof skills === 'string'
      ? skills.split(',').map(s => s.trim()).filter(Boolean)
      : skills;

    if (skillsArray.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one skill is required.',
      });
    }

    const languagesArray = languagesSpoken
      ? (typeof languagesSpoken === 'string'
          ? languagesSpoken.split(',').map(l => l.trim()).filter(Boolean)
          : languagesSpoken)
      : ['Kannada', 'Hindi']; // Default languages

    // ── Step 7: Process uploaded files ────────────────────────────────────
    // Retain existing documents if this is a re-submission/update
    const documents = (mechanic.documents && mechanic.documents.length > 0) ? [...mechanic.documents] : [];
    const newlyUploadedCloudRefs = [];

    const upsertDoc = async (type, file) => {
      if (!file) return;
      const uploadRes = await storageService.processUploadedFile(file, 'kyc', {
        metadata: { mechanicId: mechanic._id.toString() },
      });
      if (uploadRes.storageMode === 'cloud') {
        newlyUploadedCloudRefs.push(uploadRes.storageRef);
      }
      const idx = documents.findIndex(d => d.type === type);
      const docEntry = {
        type,
        fileUrl: uploadRes.storageRef,
        status: 'pending',
        uploadedAt: new Date(),
      };
      if (idx >= 0) {
        documents[idx] = docEntry;
      } else {
        documents.push(docEntry);
      }
    };

    if (req.files) {
      if (req.files.aadhaar?.[0]) await upsertDoc('aadhar', req.files.aadhaar[0]);
      if (req.files.drivingLicence?.[0]) await upsertDoc('driving_licence', req.files.drivingLicence[0]);
      if (req.files.vehicleRC?.[0]) await upsertDoc('other', req.files.vehicleRC[0]);
      if (req.files.workshopPhoto?.[0]) await upsertDoc('workshop_photo', req.files.workshopPhoto[0]);
      if (req.files.toolkitPhoto?.[0]) await upsertDoc('toolkit_photo', req.files.toolkitPhoto[0]);
      if (req.files.policeCertificate?.[0]) await upsertDoc('police_clearance', req.files.policeCertificate[0]);
    }

    // ── Step 8: Update the mechanic document with all registration data ──
    mechanic.name              = name.trim();
    mechanic.skills            = skillsArray;
    mechanic.experienceYears   = experienceYears ? Number(experienceYears) : 0;
    mechanic.languagesSpoken   = languagesArray;
    mechanic.shopName          = shopName || '';
    mechanic.workshopName      = shopName || '';
    mechanic.shopAddress       = shopAddress || '';
    mechanic.address           = shopAddress || '';
    mechanic.aadharNumber      = aadharNumber || '';
    mechanic.panNumber         = panNumber || '';
    mechanic.drivingLicenceNo  = drivingLicenceNo || '';

    // Multiple service vehicles handling
    let parsedVehicleTypes = [];
    if (ownVehicleTypes) {
      parsedVehicleTypes = Array.isArray(ownVehicleTypes)
        ? ownVehicleTypes
        : (typeof ownVehicleTypes === 'string' ? ownVehicleTypes.split(',').map(v => v.trim()).filter(Boolean) : []);
    } else if (ownVehicleType) {
      parsedVehicleTypes = Array.isArray(ownVehicleType)
        ? ownVehicleType
        : (typeof ownVehicleType === 'string' ? ownVehicleType.split(',').map(v => v.trim()).filter(Boolean) : []);
    }
    if (parsedVehicleTypes.length === 0) {
      parsedVehicleTypes = ['bike'];
    }
    mechanic.ownVehicleTypes   = parsedVehicleTypes;
    mechanic.ownVehicleType    = parsedVehicleTypes[0];

    mechanic.ownVehicleNumber  = ownVehicleNumber || '';
    mechanic.ownVehicleModel   = ownVehicleModel || '';
    mechanic.documents         = documents;
    mechanic.verificationStatus = 'pending';
    mechanic.isVerified        = false;
    mechanic.rejectionReason   = ''; // Clear any previous rejection note on fresh submission

    // ── Step 9: Save to MongoDB (with cleanup if database write fails) ────
    try {
      await mechanic.save();
    } catch (saveErr) {
      // Clean up newly created cloud objects so no orphan objects are left
      for (const cloudRef of newlyUploadedCloudRefs) {
        try {
          await storageService.deleteObject(cloudRef);
        } catch (_) {}
      }
      throw saveErr;
    }

    // ── Step 10: Return success response ─────────────────────────────────
    res.status(isAlreadyRegistered ? 200 : 201).json({
      success: true,
      message: isAlreadyRegistered
        ? 'Mechanic profile and KYC documents updated successfully. Awaiting admin verification.'
        : 'Registration submitted successfully. Awaiting admin verification.',
      mechanic: {
        _id: mechanic._id,
        name: mechanic.name,
        phone: mechanic.phone,
        skills: mechanic.skills,
        experienceYears: mechanic.experienceYears,
        languagesSpoken: mechanic.languagesSpoken,
        shopName: mechanic.shopName,
        ownVehicleTypes: mechanic.ownVehicleTypes,
        ownVehicleType: mechanic.ownVehicleType,
        verificationStatus: mechanic.verificationStatus,
        documentsCount: mechanic.documents.length,
      },
    });

  } catch (error) {
    next(error); // Pass to global error handler in errorHandler.js
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET NEARBY MECHANICS (Day 8)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * GET /api/mechanics/nearby?lat=12.9352&lng=77.6245&radius=5&skill=puncture_repair
 *
 * WHEN IS THIS CALLED?
 * When a user's vehicle breaks down, the app sends their GPS location
 * and asks: "Who is nearby, verified, online, and can fix my problem?"
 *
 * This is the MOST IMPORTANT query in the entire app — it powers the map.
 *
 * HOW IT WORKS:
 * 1. User's app gets GPS coordinates via navigator.geolocation
 * 2. App sends lat/lng to this endpoint
 * 3. MongoDB runs a geospatial query using the 2dsphere index on currentLocation
 * 4. Returns mechanics sorted by distance (closest first)
 *
 * QUERY PARAMETERS:
 *   lat    — User's latitude (required)  Example: 12.9352
 *   lng    — User's longitude (required) Example: 77.6245
 *   radius — Search radius in km (optional, default: 5, max: 50)
 *   skill  — Filter by specific skill (optional) Example: "puncture_repair"
 *
 * IMPORTANT — COORDINATE ORDER:
 *   Google Maps uses: (lat, lng) — latitude first
 *   MongoDB GeoJSON uses: [lng, lat] — LONGITUDE first
 *   We accept lat/lng from the user (Google Maps style) and convert internally.
 *
 * RESPONSE:
 *   200 — { success: true, count: N, mechanics: [...] }
 *   400 — Missing lat/lng
 *   500 — Server error
 */
const getNearbyMechanics = async (req, res, next) => {
  try {
    // ── Step 1: Read query parameters ────────────────────────────────────
    const { lat, lng, radius, skill } = req.query;

    // ── Step 2: Validate required params ─────────────────────────────────
    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'lat and lng query parameters are required. Example: /nearby?lat=12.9352&lng=77.6245',
      });
    }

    const latitude  = parseFloat(lat);
    const longitude = parseFloat(lng);

    // Validate ranges
    if (isNaN(latitude) || isNaN(longitude)) {
      return res.status(400).json({
        success: false,
        message: 'lat and lng must be valid numbers.',
      });
    }

    if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      return res.status(400).json({
        success: false,
        message: 'Invalid coordinates. lat: -90 to 90, lng: -180 to 180.',
      });
    }

    // Default radius: 5km, Max: 50km
    const searchRadius = Math.min(parseFloat(radius) || 5, 50);
    // Convert km to meters (MongoDB $maxDistance expects meters)
    const maxDistanceMeters = searchRadius * 1000;

    // ── Step 3: Build the MongoDB query ──────────────────────────────────
    /**
     * MongoDB $near query:
     * - Uses the 2dsphere index on currentLocation (created in Day 5)
     * - Finds documents whose currentLocation is within maxDistanceMeters
     * - Automatically sorts results by distance (closest first)
     * - $geometry specifies the center point in GeoJSON format
     *
     * Filter conditions:
     * - verificationStatus: 'approved' — admin has verified their documents
     * - isVerified: true — quick boolean flag matching verificationStatus
     * - isOnline: true — mechanic has the app open and is available
     * - isOnDuty: false — not currently serving another customer
     */
    const query = {
      currentLocation: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [longitude, latitude], // MongoDB: [lng, lat] — longitude first!
          },
          $maxDistance: maxDistanceMeters,
        },
      },
      verificationStatus: 'approved',
      isVerified: true,
      isOnline: true,
      isOnDuty: false,
    };

    // Optional: filter by specific skill
    // Example: /nearby?skill=puncture_repair
    // Only shows mechanics who can do that specific repair
    if (skill) {
      query.skills = skill; // MongoDB matches if skill is in the array
    }

    // ── Step 4: Execute the query ────────────────────────────────────────
    /**
     * .select() — Only return fields needed for the map/list display
     * We DON'T need: documents, bankAccount, firebaseUID, fcmToken, etc.
     * This keeps the response small and fast.
     *
     * .limit(20) — Cap results to prevent massive responses
     * In a city like Bengaluru, there could be hundreds of mechanics within 5km.
     * The user only sees ~10–20 on the map at once anyway.
     */
    const mechanics = await Mechanic.find(query)
      .select(
        'name phone skills experienceYears languagesSpoken ' +
        'shopName workshopName currentLocation ownVehicleType ownVehicleTypes ' +
        'trustScore profilePhoto verificationStatus isVerified'
      )
      .limit(20);

    // ── Step 5: Calculate distance for each mechanic ─────────────────────
    /**
     * MongoDB $near sorts by distance but doesn't RETURN the distance.
     * We calculate it ourselves using the Haversine formula.
     *
     * HAVERSINE FORMULA:
     * Calculates the "as-the-crow-flies" distance between two GPS points
     * on Earth's surface, accounting for the curvature of the Earth.
     *
     * Named after the haversine trigonometric function.
     * Accuracy: within 0.5% for short distances (good enough for our use case).
     *
     * This is the same formula Google Maps uses internally.
     */
    const results = mechanics.map((mech) => {
      const mechObj = mech.toObject(); // Convert Mongoose document to plain JS object

      // Calculate distance and extract map coordinates if mechanic has coordinates
      if (mech.currentLocation && mech.currentLocation.coordinates) {
        const [mechLng, mechLat] = mech.currentLocation.coordinates;
        mechObj.distance = calculateDistance(latitude, longitude, mechLat, mechLng);
        // Expose explicit { lat, lng } coordinates for Google Maps marker rendering
        mechObj.coordinates = { lat: mechLat, lng: mechLng };
      } else {
        mechObj.distance = null;
        mechObj.coordinates = null;
      }

      mechObj.shopName = mech.shopName || mech.workshopName || '';
      mechObj.workshopName = mech.workshopName || mech.shopName || '';
      mechObj.verificationStatus = mech.verificationStatus || 'approved';
      mechObj.isVerified = Boolean(mech.isVerified);

      // Retain currentLocation (GeoJSON) and coordinates ({lat, lng}) for map rendering
      return mechObj;
    });

    // ── Step 6: Return response ──────────────────────────────────────────
    res.status(200).json({
      success: true,
      count: results.length,
      searchRadius: searchRadius,
      unit: 'km',
      mechanics: results,
    });

  } catch (error) {
    // If 2dsphere index doesn't exist or no mechanics have location set,
    // MongoDB may throw an error. Handle gracefully.
    if (error.code === 2 || error.codeName === 'BadValue') {
      return res.status(200).json({
        success: true,
        count: 0,
        searchRadius: parseFloat(req.query.radius) || 5,
        unit: 'km',
        mechanics: [],
        note: 'No mechanics with GPS location found in the search area.',
      });
    }
    next(error);
  }
};


// ─────────────────────────────────────────────────────────────────────────────
// HELPER: Haversine Distance Formula
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Calculates the distance between two GPS points on Earth's surface.
 *
 * @param {number} lat1 — Latitude of point 1 (e.g., user's location)
 * @param {number} lng1 — Longitude of point 1
 * @param {number} lat2 — Latitude of point 2 (e.g., mechanic's location)
 * @param {number} lng2 — Longitude of point 2
 * @returns {number} Distance in kilometres, rounded to 1 decimal place
 *
 * EXAMPLE:
 *   calculateDistance(12.9352, 77.6245, 12.9400, 77.6300)
 *   → 0.7 (0.7 km between these two Bengaluru locations)
 *
 * WHY NOT USE GOOGLE DISTANCE MATRIX API?
 * - Google API gives driving distance (road distance), which is more accurate
 * - But it costs money per request ($5 per 1000 requests)
 * - Haversine gives straight-line distance, which is "good enough" for:
 *   - Sorting mechanics by proximity
 *   - Showing approximate distance on the map
 * - We'll use Google Distance Matrix on Day 27 for actual ETA calculation
 */
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth's radius in kilometres

  // Convert degrees to radians
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c; // Distance in km

  return Math.round(distance * 10) / 10; // Round to 1 decimal place
}

// ─────────────────────────────────────────────────────────────────────────────
// GET MECHANIC PUBLIC PROFILE (Day 14)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * GET /api/mechanics/:id
 *
 * Fetches public profile, specializations, and multi-dimensional trust score badge.
 * Excludes sensitive personal & financial records (Aadhar, PAN, bank details, FCM token).
 */
const getMechanicById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const mechanic = await Mechanic.findById(id)
      .select('-aadharNumber -panNumber -drivingLicenceNo -documents -bankAccount -fcmToken -firebaseUID');

    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: 'Mechanic profile not found',
      });
    }

    res.status(200).json({
      success: true,
      data: mechanic,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// UPDATE MECHANIC GPS LOCATION (Day 14)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * PATCH /api/mechanics/location
 *
 * Updates the mechanic's live GPS coordinates.
 * Stored as GeoJSON Point [lng, lat] for accurate proximity queries ($near).
 * Broadcasts location updates via Socket.IO if the mechanic is on active duty.
 *
 * Body:
 *   lat - Latitude (-90 to +90)
 *   lng - Longitude (-180 to +180)
 */
const updateLocation = async (req, res, next) => {
  try {
    const currentUserId = req.user.id || req.user._id;
    let { lat, lng, coordinates } = req.body;

    if ((lat === undefined || lng === undefined) && Array.isArray(coordinates) && coordinates.length === 2) {
      lng = coordinates[0];
      lat = coordinates[1];
    }

    if (lat === undefined || lng === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Latitude (lat) and Longitude (lng) are required',
      });
    }

    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);

    if (isNaN(latitude) || latitude < -90 || latitude > 90) {
      return res.status(400).json({
        success: false,
        message: 'Invalid latitude. Must be a number between -90 and 90.',
      });
    }

    if (isNaN(longitude) || longitude < -180 || longitude > 180) {
      return res.status(400).json({
        success: false,
        message: 'Invalid longitude. Must be a number between -180 and 180.',
      });
    }

    let mechanic = await Mechanic.findById(currentUserId);
    if (!mechanic && req.user.phone) {
      mechanic = await Mechanic.findOne({ phone: req.user.phone });
    }

    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: 'Mechanic profile not found for this user account',
      });
    }

    // Update GeoJSON Point coordinates in [longitude, latitude] order
    mechanic.currentLocation = {
      type: 'Point',
      coordinates: [longitude, latitude],
    };
    mechanic.lastLocationAt = new Date();

    await mechanic.save();

    // Broadcast over Socket.IO if on active duty and io is available
    if (req.io && mechanic.isOnDuty) {
      req.io.emit('mechanic:location_updated', {
        mechanicId: mechanic._id,
        location: { lat: latitude, lng: longitude },
        updatedAt: mechanic.lastLocationAt,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Location updated successfully',
      currentLocation: mechanic.currentLocation,
      lastLocationAt: mechanic.lastLocationAt,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// TOGGLE MECHANIC ONLINE / OFFLINE DUTY STATUS (Day 14)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * PATCH /api/mechanics/status
 *
 * Toggles mechanic duty status: Online (ready to receive jobs) vs Offline.
 * Enforces admin verification gate: unverified mechanics cannot go online.
 *
 * Body:
 *   isOnline - Boolean (true or false). If omitted, toggles current status.
 */
const updateStatus = async (req, res, next) => {
  try {
    const currentUserId = req.user.id || req.user._id;

    let mechanic = await Mechanic.findById(currentUserId);
    if (!mechanic && req.user.phone) {
      mechanic = await Mechanic.findOne({ phone: req.user.phone });
    }

    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: 'Mechanic profile not found for this user account',
      });
    }

    let targetOnline;
    if (req.body.isOnline !== undefined) {
      targetOnline = typeof req.body.isOnline === 'string'
        ? req.body.isOnline.toLowerCase() === 'true'
        : Boolean(req.body.isOnline);
    } else if (req.body.status !== undefined) {
      targetOnline = typeof req.body.status === 'string'
        ? req.body.status.toLowerCase() === 'online'
        : Boolean(req.body.status);
    } else {
      targetOnline = !mechanic.isOnline;
    }

    // Verification Safety Gate: unverified mechanics cannot go online
    if (targetOnline && mechanic.verificationStatus !== 'approved') {
      return res.status(403).json({
        success: false,
        message: `Cannot go online. Profile verification status is '${mechanic.verificationStatus}'. Documents must be approved by an administrator before accepting jobs.`,
      });
    }

    mechanic.isOnline = targetOnline;

    // Self-healing: reconcile isOnDuty with actual database state
    const activeJobExists = await ServiceRequest.exists({
      mechanicId: mechanic._id,
      status: { $in: ['accepted', 'en_route', 'arrived', 'in_progress'] }
    });
    mechanic.isOnDuty = Boolean(activeJobExists);

    await mechanic.save();

    // Broadcast status change via Socket.IO if available
    if (req.io) {
      req.io.emit('mechanic:status_updated', {
        mechanicId: mechanic._id,
        isOnline: mechanic.isOnline,
        verificationStatus: mechanic.verificationStatus,
      });
    }

    res.status(200).json({
      success: true,
      message: `Mechanic is now ${mechanic.isOnline ? 'Online and available for jobs' : 'Offline'}`,
      isOnline: mechanic.isOnline,
      verificationStatus: mechanic.verificationStatus,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET MECHANIC DASHBOARD SUMMARY & LIVE SHIFT STATS (Day 23)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * GET /api/mechanics/dashboard
 *
 * Scoped to the authenticated mechanic.
 * Returns:
 * - Mechanic profile info (name, shopName, verificationStatus, isOnline, isOnDuty, trustScore)
 * - Shift stats: Today's Earnings, Completed Jobs, Active Hours, Trust Rating
 * - Geographic demand hotspot (real-time pending breakdown density in zone)
 * - Recent 5 jobs with customer vehicle, issue, address, status, fare
 */
const getMechanicDashboard = async (req, res, next) => {
  try {
    const currentUserId = req.user.id || req.user._id;

    let mechanic = await Mechanic.findById(currentUserId);
    if (!mechanic && req.user.phone) {
      mechanic = await Mechanic.findOne({ phone: req.user.phone });
    }

    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: 'Mechanic profile not found for this user account',
      });
    }

    // Today's date threshold (midnight local)
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // Fetch all jobs assigned to this mechanic
    const filter = { mechanicId: mechanic._id };
    const allJobs = await ServiceRequest.find(filter)
      .populate('userId', 'name phone email')
      .sort({ createdAt: -1 });

    // Self-healing: verify whether mechanic truly has an ongoing active breakdown job in database
    const activeJob = allJobs.find((j) => ['accepted', 'en_route', 'arrived', 'in_progress'].includes(j.status));
    const shouldBeOnDuty = Boolean(activeJob);
    if (mechanic.isOnDuty !== shouldBeOnDuty) {
      mechanic.isOnDuty = shouldBeOnDuty;
      await Mechanic.findByIdAndUpdate(mechanic._id, { isOnDuty: shouldBeOnDuty });
    }

    const completedJobsAll = allJobs.filter((j) => j.status === 'completed');

    // Jobs completed today
    const todayCompletedJobs = completedJobsAll.filter((j) => {
      const compDate = j.completedAt ? new Date(j.completedAt) : new Date(j.updatedAt);
      return compDate >= startOfToday;
    });

    // Helper to calculate partner net earnings for a job (RF-FIN-01 Decision 1: Labor Only Commission)
    const getJobNetEarnings = (j) => {
      const breakdown = j.fare?.fareBreakdown;
      if (breakdown?.netMechanicPayout !== undefined && breakdown?.netMechanicPayout !== null) {
        return Number(breakdown.netMechanicPayout);
      }
      const labor = Number(breakdown?.laborCharge ?? j.fare?.baseLabor ?? 0);
      const parts = Number(breakdown?.partsCharge ?? 0);
      const tip = Number(breakdown?.tip ?? 0);
      const commission = Math.round(labor * 0.15 * 100) / 100;
      return Math.round(((labor - commission) + parts + tip) * 100) / 100;
    };

    const todayEarnings = todayCompletedJobs.reduce((sum, j) => sum + getJobNetEarnings(j), 0);
    const lifetimeEarnings = completedJobsAll.reduce((sum, j) => sum + getJobNetEarnings(j), 0);

    // Recent 5 jobs summary
    const recentJobs = allJobs.slice(0, 5).map((j) => ({
      _id: j._id,
      serviceTitle: j.serviceTitle || j.issueType,
      issueType: j.issueType,
      status: j.status,
      vehicle: j.vehicle,
      address: j.address || j.location?.address || 'Breakdown Spot',
      totalFare: (j.fare && (j.fare.finalFare ?? j.fare.totalFare ?? j.fare.estimatedFare)) || 0,
      createdAt: j.createdAt,
      completedAt: j.completedAt,
    }));

    // Real-time demand hotspot analysis: pending requests created in the last 3 hours
    const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000);
    const pendingNearCount = await ServiceRequest.countDocuments({
      status: 'pending',
      createdAt: { $gte: threeHoursAgo },
    });

    // Truthful Trust Score evaluation based on genuine completed jobs & ratings:
    const ratingsCount = mechanic.trustScore?.totalRatings || 0;
    const overallScore = ratingsCount > 0 ? (mechanic.trustScore?.overall || 0) : 0;
    const trustTier = mechanic.trustScore?.trustLevel || 'Bronze';

    res.status(200).json({
      success: true,
      data: {
        mechanic: {
          _id: mechanic._id,
          name: mechanic.name || 'Mechanic Partner',
          phone: mechanic.phone,
          shopName: mechanic.shopName || mechanic.workshopName || 'RapidFix Partner Workshop',
          isOnline: Boolean(mechanic.isOnline),
          isOnDuty: Boolean(mechanic.isOnDuty),
          verificationStatus: mechanic.verificationStatus || 'pending',
          isVerified: Boolean(mechanic.isVerified),
          trustScore: {
            overall: overallScore,
            totalRatings: ratingsCount,
            trustLevel: trustTier,
          },
          skills: mechanic.skills || [],
          currentLocation: mechanic.currentLocation || null,
        },
        stats: {
          todayEarnings,
          todayJobsCompleted: todayCompletedJobs.length,
          totalJobsCompleted: completedJobsAll.length,
          lifetimeEarnings,
          activeHours: null, // Honest: Active shift duration logging is not recorded as session blocks
          trustRating: overallScore,
          trustLevel: trustTier,
          totalRatings: ratingsCount,
        },
        hotspot: {
          available: pendingNearCount > 0,
          pendingRequestsCount: pendingNearCount,
          description: pendingNearCount > 0
            ? `${pendingNearCount} active breakdown request${pendingNearCount > 1 ? 's' : ''} currently awaiting dispatch in your coverage sector.`
            : 'Demand insights will appear when sufficient breakdown request volume is active in your coverage zone.',
        },
        recentJobs,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER: getMechanicEarningsLedger (Day 26 - Stitch Screen 13)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * GET /api/mechanics/earnings
 *
 * Scoped strictly to the authenticated mechanic partner.
 * Returns:
 * - 7-day daily earnings bar chart data (with 0-fill for days without jobs)
 * - Financial performance breakdown (Gross GMV, Base labor, Parts, Platform fee, GST, Net payout)
 * - Weekly settlement batch history derived from completed services
 */
const getMechanicEarningsLedger = async (req, res, next) => {
  try {
    const currentUserId = req.user.id || req.user._id;

    let mechanic = await Mechanic.findById(currentUserId);
    if (!mechanic && req.user.phone) {
      mechanic = await Mechanic.findOne({ phone: req.user.phone });
    }

    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: 'Mechanic profile not found for this user account',
      });
    }

    // Fetch all completed jobs for this mechanic
    const completedJobs = await ServiceRequest.find({
      mechanicId: mechanic._id,
      status: 'completed',
    })
      .populate('userId', 'name phone')
      .sort({ completedAt: -1, createdAt: -1 });

    // 1. Build 7-day daily aggregation window (6 days ago to today)
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const now = new Date();
    const sevenDayData = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const nextD = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i + 1);

      const dayJobs = completedJobs.filter((job) => {
        const jobDate = job.completedAt ? new Date(job.completedAt) : new Date(job.createdAt);
        return jobDate >= d && jobDate < nextD;
      });

      const dayGross = dayJobs.reduce((sum, j) => {
        const amt = (j.fare && (j.fare.finalFare ?? j.fare.totalFare ?? j.fare.estimatedFare)) || 0;
        return sum + Number(amt);
      }, 0);

      const dayNet = dayJobs.reduce((sum, j) => {
        const breakdown = j.fare?.fareBreakdown;
        if (breakdown?.netMechanicPayout !== undefined && breakdown?.netMechanicPayout !== null) {
          return sum + Number(breakdown.netMechanicPayout);
        }
        const labor = Number(breakdown?.laborCharge || 0);
        const parts = Number(breakdown?.partsCharge || 0);
        const tip = Number(breakdown?.tip || 0);
        const commission = Math.round(labor * 0.15 * 100) / 100;
        return sum + Math.round(((labor - commission) + parts + tip) * 100) / 100;
      }, 0);

      sevenDayData.push({
        date: d.toISOString().split('T')[0],
        dayName: dayNames[d.getDay()],
        dayNumber: d.getDate(),
        month: d.toLocaleString('en-US', { month: 'short' }),
        gross: Math.round(dayGross * 100) / 100,
        net: Math.round(dayNet * 100) / 100,
        jobsCount: dayJobs.length,
      });
    }

    // 2. Aggregate lifetime financial breakdown (RF-FIN-01 Decisions 1 & 2)
    let totalGrossGMV = 0;
    let totalBaseLabor = 0;
    let totalParts = 0;
    let totalCustomerPlatformFees = 0;
    let totalMechanicCommission = 0;
    let totalGst = 0;
    let totalTips = 0;
    let totalNetPayout = 0;
    let totalSettled = 0;
    let totalPendingPayout = 0;

    // Cash accounting aggregations
    let totalCashCollected = 0;
    let totalPlatformSettlementObligation = 0;
    let totalAmountSettledToPlatform = 0;

    completedJobs.forEach((job) => {
      const gross = (job.fare && (job.fare.finalFare ?? job.fare.totalFare ?? job.fare.estimatedFare)) || 0;
      const breakdown = job.fare?.fareBreakdown || {};
      const labor = Number(breakdown.laborCharge || 0);
      const parts = Number(breakdown.partsCharge || 0);
      const fee = Number(breakdown.platformFee || breakdown.convenienceFee || 0);
      const gst = Number(breakdown.gst || 0);
      const tip = Number(breakdown.tip || 0);

      // Decision 1: 15% commission applies to labor ONLY
      const commission = breakdown.mechanicCommission !== undefined && breakdown.mechanicCommission !== null
        ? Number(breakdown.mechanicCommission)
        : Math.round(labor * 0.15 * 100) / 100;

      const netJob = breakdown.netMechanicPayout !== undefined && breakdown.netMechanicPayout !== null
        ? Number(breakdown.netMechanicPayout)
        : Math.round(((labor - commission) + parts + tip) * 100) / 100;

      totalGrossGMV += Number(gross);
      totalBaseLabor += labor;
      totalParts += parts;
      totalCustomerPlatformFees += fee;
      totalMechanicCommission += commission;
      totalGst += gst;
      totalTips += tip;
      totalNetPayout += netJob;

      if (job.fare && (job.fare.settlementStatus === 'settled' || job.fare.paymentStatus === 'paid')) {
        totalSettled += netJob;
      } else {
        totalPendingPayout += netJob;
      }

      // Decision 2: Cash collections and settlement obligations
      if (job.fare?.paymentMethod === 'cash') {
        totalCashCollected += Number(job.fare.cashCollected || gross);
        totalPlatformSettlementObligation += Number(job.fare.platformSettlementObligation || (fee + commission + gst));
        totalAmountSettledToPlatform += Number(job.fare.amountVerified || job.fare.amountRemitted || 0);
      }
    });

    // 3. Weekly settlement cycle history
    // Group completed jobs by calendar week starting on Monday
    const settlementsByWeek = {};
    completedJobs.forEach((job) => {
      const jobDate = job.completedAt ? new Date(job.completedAt) : new Date(job.createdAt);
      // Determine Monday of the week
      const day = jobDate.getDay();
      const diff = jobDate.getDate() - day + (day === 0 ? -6 : 1);
      const monday = new Date(new Date(jobDate).setDate(diff));
      monday.setHours(0, 0, 0, 0);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      sunday.setHours(23, 59, 59, 999);

      const weekKey = `${monday.getFullYear()}-W${Math.ceil(monday.getDate() / 7)}`;
      const periodLabel = `${monday.getDate()} ${monday.toLocaleString('en-US', { month: 'short' })} - ${sunday.getDate()} ${sunday.toLocaleString('en-US', { month: 'short' })} ${sunday.getFullYear()}`;

      if (!settlementsByWeek[weekKey]) {
        settlementsByWeek[weekKey] = {
          cycleId: `SETTLE-${weekKey}`,
          period: periodLabel,
          weekStart: monday,
          weekEnd: sunday,
          grossEarnings: 0,
          platformDeductions: 0,
          mechanicCommission: 0,
          netPayout: 0,
          jobsCount: 0,
          status: 'PENDING_CYCLE',
          settlementRef: 'PENDING_BANK_BATCH',
        };
      }

      const gross = (job.fare && (job.fare.finalFare ?? job.fare.totalFare ?? job.fare.estimatedFare)) || 0;
      const breakdown = job.fare?.fareBreakdown || {};
      const fee = Number(breakdown.platformFee || breakdown.convenienceFee || 0);
      const labor = Number(breakdown.laborCharge || 0);
      const parts = Number(breakdown.partsCharge || 0);
      const tip = Number(breakdown.tip || 0);
      const commission = breakdown.mechanicCommission !== undefined && breakdown.mechanicCommission !== null
        ? Number(breakdown.mechanicCommission)
        : Math.round(labor * 0.15 * 100) / 100;
      const net = breakdown.netMechanicPayout !== undefined && breakdown.netMechanicPayout !== null
        ? Number(breakdown.netMechanicPayout)
        : Math.round(((labor - commission) + parts + tip) * 100) / 100;

      settlementsByWeek[weekKey].grossEarnings += Number(gross);
      settlementsByWeek[weekKey].platformDeductions += Number(fee);
      settlementsByWeek[weekKey].mechanicCommission += commission;
      settlementsByWeek[weekKey].netPayout += net;
      settlementsByWeek[weekKey].jobsCount += 1;
    });

    const weeklySettlements = Object.values(settlementsByWeek).sort((a, b) => b.weekStart - a.weekStart);

    res.status(200).json({
      success: true,
      data: {
        mechanic: {
          _id: mechanic._id,
          name: mechanic.name,
          workshopName: mechanic.workshopName || mechanic.shopName,
          phone: mechanic.phone,
        },
        chart7Days: sevenDayData,
        performance: {
          grossGMV: Math.round(totalGrossGMV * 100) / 100,
          baseLaborEarnings: Math.round(totalBaseLabor * 100) / 100,
          partsRevenue: Math.round(totalParts * 100) / 100,
          customerPlatformFees: Math.round(totalCustomerPlatformFees * 100) / 100,
          platformCommission: Math.round(totalCustomerPlatformFees * 100) / 100,
          mechanicCommission: Math.round(totalMechanicCommission * 100) / 100,
          mechanicCommissionRate: 0.15,
          statutoryGst: Math.round(totalGst * 100) / 100,
          customerTips: Math.round(totalTips * 100) / 100,
          netPayout: Math.round(totalNetPayout * 100) / 100,
          paidOut: Math.round(totalSettled * 100) / 100,
          pendingPayout: Math.round(totalPendingPayout * 100) / 100,
          totalCompletedJobs: completedJobs.length,
          cashCollection: {
            totalCashCollected: Math.round(totalCashCollected * 100) / 100,
            platformSettlementObligation: Math.round(totalPlatformSettlementObligation * 100) / 100,
            amountSettledToPlatform: Math.round(totalAmountSettledToPlatform * 100) / 100,
            netCashRetainedByMechanic: Math.round((totalCashCollected - totalPlatformSettlementObligation) * 100) / 100,
          },
        },
        weeklySettlements,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET ROUTE ETA (Road-Route Driving ETA via Google Directions API)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * GET /api/mechanics/route-eta?originLat=12.9352&originLng=77.6245&destLat=12.9716&destLng=77.5946
 *
 * CALCULATES:
 * Real driving time and road distance between mechanic coordinates (origin)
 * and customer breakdown coordinates (destination) via Google Directions API.
 * 
 * Enforces secure server-side execution so client never exposes the API key.
 */
const getRouteEta = async (req, res, next) => {
  try {
    const { originLat, originLng, destLat, destLng } = req.query;

    const oLat = parseFloat(originLat);
    const oLng = parseFloat(originLng);
    const dLat = parseFloat(destLat);
    const dLng = parseFloat(destLng);

    if (isNaN(oLat) || isNaN(oLng) || isNaN(dLat) || isNaN(dLng)) {
      return res.status(400).json({
        success: false,
        message: 'Valid originLat, originLng, destLat, and destLng query parameters are required.',
      });
    }

    // Identical point check (< 10 meters)
    if (Math.abs(oLat - dLat) < 0.0001 && Math.abs(oLng - dLng) < 0.0001) {
      return res.status(200).json({
        success: true,
        data: {
          durationMinutes: 1,
          durationText: '1 min',
          distanceKm: 0.1,
          distanceText: '0.1 km',
          routeSummary: 'Arrived at destination',
          provider: 'google_directions',
        },
      });
    }

    const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;

    if (!apiKey) {
      logger.warn('[getRouteEta] No Google Maps API key found in server environment');
      return res.status(503).json({
        success: false,
        message: 'Google Maps routing service is not configured on the server.',
      });
    }

    // Modern Google Routes API v2 (Google Cloud's primary routing service for modern projects)
    try {
      const routesRes = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.description',
        },
        body: JSON.stringify({
          origin: { location: { latLng: { latitude: Number(oLat), longitude: Number(oLng) } } },
          destination: { location: { latLng: { latitude: Number(dLat), longitude: Number(dLng) } } },
          travelMode: 'DRIVE',
          routingPreference: 'TRAFFIC_AWARE',
        }),
      });

      if (routesRes.ok) {
        const routesData = await routesRes.json();
        if (routesData.routes && routesData.routes.length > 0) {
          const route = routesData.routes[0];
          const durationSeconds = parseInt(route.duration?.replace('s', '') || '60', 10);
          const durationMinutes = Math.max(1, Math.round(durationSeconds / 60));
          const distanceMeters = route.distanceMeters || 100;
          const distanceKm = Math.round((distanceMeters / 1000) * 10) / 10;

          return res.status(200).json({
            success: true,
            data: {
              durationMinutes,
              durationText: `${durationMinutes} mins`,
              distanceKm,
              distanceText: `${distanceKm} km`,
              routeSummary: route.description || 'Fastest driving route (live traffic)',
              provider: 'google_routes',
            },
          });
        }
      }
    } catch (routesErr) {
      logger.warn('[getRouteEta] Google Routes API v2 error, falling back to legacy Directions API:', routesErr?.message || routesErr);
    }

    // Fallback: Legacy Google Directions API
    const directionsUrl = `https://maps.googleapis.com/maps/api/directions/json?origin=${oLat},${oLng}&destination=${dLat},${dLng}&mode=driving&departure_time=now&key=${apiKey}`;

    const googleRes = await fetch(directionsUrl);
    if (!googleRes.ok) {
      logger.error(`[getRouteEta] Google Directions API HTTP error: ${googleRes.status}`);
      return res.status(502).json({
        success: false,
        message: `Google Directions API HTTP error: ${googleRes.status}`,
      });
    }

    const googleData = await googleRes.json();

    if (googleData.status !== 'OK' || !googleData.routes || googleData.routes.length === 0) {
      logger.warn(`[getRouteEta] Google Directions returned status: ${googleData.status}`);
      return res.status(200).json({
        success: false,
        status: googleData.status,
        message: googleData.error_message || `No drivable road route found (${googleData.status}).`,
      });
    }

    const primaryRoute = googleData.routes[0];
    const leg = primaryRoute.legs && primaryRoute.legs[0];

    if (!leg) {
      return res.status(200).json({
        success: false,
        message: 'Route leg details missing from Google Directions response.',
      });
    }

    const durationObj = leg.duration_in_traffic || leg.duration;
    const durationSeconds = durationObj.value;
    const durationMinutes = Math.max(1, Math.round(durationSeconds / 60));
    const distanceMeters = leg.distance.value;
    const distanceKm = Math.round((distanceMeters / 1000) * 10) / 10;

    res.status(200).json({
      success: true,
      data: {
        durationMinutes,
        durationText: durationObj.text || `${durationMinutes} mins`,
        distanceKm,
        distanceText: leg.distance.text || `${distanceKm} km`,
        routeSummary: primaryRoute.summary || 'Fastest driving route',
        provider: 'google_directions',
      },
    });
  } catch (error) {
    logger.error('[getRouteEta] Error calculating road-route ETA:', error);
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// UPDATE FCM PUSH NOTIFICATION TOKEN (Day 42 + Day 43)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * PATCH /api/mechanics/fcm-token
 *
 * Registers or refreshes the authenticated mechanic's Firebase Cloud Messaging token.
 * Enables push notifications for incoming breakdown dispatches even when app is backgrounded.
 */
const updateFCMToken = async (req, res, next) => {
  try {
    const currentUserId = req.user.id || req.user._id;
    const { fcmToken } = req.body;

    if (!fcmToken || typeof fcmToken !== 'string' || !fcmToken.trim()) {
      return res.status(400).json({
        success: false,
        message: 'A valid fcmToken string is required.',
      });
    }

    const trimmedToken = fcmToken.trim();

    // Verify authenticated user is a mechanic
    const mechanic = await Mechanic.findById(currentUserId);
    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: 'Mechanic account not found.',
      });
    }

    // Update FCM token and timestamp
    mechanic.fcmToken = trimmedToken;
    mechanic.fcmUpdatedAt = new Date();
    await mechanic.save();

    logger.info(`[FCM] Updated push token for mechanic ${mechanic.name || mechanic._id} (${trimmedToken.slice(-8)})`);

    return res.status(200).json({
      success: true,
      message: 'FCM push notification token updated successfully.',
      data: {
        fcmToken: mechanic.fcmToken,
        fcmUpdatedAt: mechanic.fcmUpdatedAt,
      },
    });
  } catch (error) {
    logger.error(`[FCM] updateFCMToken error: ${error.message}`);
    return next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT
// ─────────────────────────────────────────────────────────────────────────────
module.exports = {
  register,
  getNearbyMechanics,
  getMechanicById,
  updateLocation,
  updateStatus,
  getMechanicDashboard,
  getMechanicEarningsLedger,
  getRouteEta,
  updateFCMToken,
};
