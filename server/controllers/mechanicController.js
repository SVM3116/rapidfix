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
 *   serviceCity      — "Bengaluru" (optional)
 *   shopName         — "Shiva Auto Works" (optional)
 *   shopAddress      — "MG Road, Bengaluru" (optional)
 *   aadharNumber     — "123456789012" (optional)
 *   panNumber        — "ABCDE1234F" (optional)
 *   drivingLicenceNo — "KA0120200001234" (optional)
 *   ownVehicleType   — "bike" (optional)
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

    // ── Step 3: Check if already registered (prevent double registration) ─
    // If mechanic already has a name and documents, they've already registered
    if (mechanic.name && mechanic.documents.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'You have already registered. Use the profile update endpoint to make changes.',
      });
    }

    // ── Step 4: Read text fields from form body ──────────────────────────
    const {
      name,
      skills,
      experienceYears,
      languagesSpoken,
      serviceCity,
      shopName,
      shopAddress,
      aadharNumber,
      panNumber,
      drivingLicenceNo,
      ownVehicleType,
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
    // From form: "puncture_repair,battery_jumpstart" → ['puncture_repair', 'battery_jumpstart']
    const skillsArray = typeof skills === 'string'
      ? skills.split(',').map(s => s.trim()).filter(Boolean)
      : skills; // If already an array (from JSON body)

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
    // req.files is populated by uploadMechanicDocs middleware (Day 4)
    // It looks like: { aadhaar: [FileObject], drivingLicence: [FileObject], vehicleRC: [FileObject] }
    const documents = [];

    if (!req.files || !req.files.aadhaar) {
      return res.status(400).json({
        success: false,
        message: 'Aadhaar document photo is required.',
      });
    }

    if (!req.files.drivingLicence) {
      return res.status(400).json({
        success: false,
        message: 'Driving licence photo is required.',
      });
    }

    // Add Aadhaar document
    // req.files.aadhaar[0].path = full path like "C:\...\server\uploads\aadhaar-64abc-1234.jpg"
    // We store just the relative path for portability
    documents.push({
      type: 'aadhar',
      fileUrl: `/uploads/${req.files.aadhaar[0].filename}`,
      status: 'pending', // Admin will review
    });

    // Add Driving Licence document
    documents.push({
      type: 'driving_licence',
      fileUrl: `/uploads/${req.files.drivingLicence[0].filename}`,
      status: 'pending',
    });

    // Add Vehicle RC if provided (optional)
    if (req.files.vehicleRC) {
      documents.push({
        type: 'other', // vehicleRC mapped to 'other' in our DocumentSchema enum
        fileUrl: `/uploads/${req.files.vehicleRC[0].filename}`,
        status: 'pending',
      });
    }

    // ── Step 8: Update the mechanic document with all registration data ──
    mechanic.name              = name.trim();
    mechanic.skills            = skillsArray;
    mechanic.experienceYears   = experienceYears ? Number(experienceYears) : 0;
    mechanic.languagesSpoken   = languagesArray;
    mechanic.serviceCity       = serviceCity || '';
    mechanic.shopName          = shopName || '';
    mechanic.shopAddress       = shopAddress || '';
    mechanic.aadharNumber      = aadharNumber || '';
    mechanic.panNumber         = panNumber || '';
    mechanic.drivingLicenceNo  = drivingLicenceNo || '';
    mechanic.ownVehicleType    = ownVehicleType || undefined; // undefined = don't set (enum field)
    mechanic.ownVehicleNumber  = ownVehicleNumber || '';
    mechanic.ownVehicleModel   = ownVehicleModel || '';
    mechanic.documents         = documents;
    mechanic.verificationStatus = 'pending'; // Stays pending until admin approves

    // ── Step 9: Save to MongoDB ──────────────────────────────────────────
    await mechanic.save();

    // ── Step 10: Return success response ─────────────────────────────────
    // Return a safe subset of the mechanic data (exclude sensitive fields)
    res.status(201).json({
      success: true,
      message: 'Registration submitted successfully. Awaiting admin verification.',
      mechanic: {
        _id: mechanic._id,
        name: mechanic.name,
        phone: mechanic.phone,
        skills: mechanic.skills,
        experienceYears: mechanic.experienceYears,
        languagesSpoken: mechanic.languagesSpoken,
        serviceCity: mechanic.serviceCity,
        shopName: mechanic.shopName,
        verificationStatus: mechanic.verificationStatus,
        documentsCount: mechanic.documents.length,
      },
    });

  } catch (error) {
    next(error); // Pass to global error handler in errorHandler.js
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Export all controller functions for use in mechanicRoutes.js
 * Currently only 'register' — more will be added in later days:
 * - updateProfile  (Day TBD)
 * - updateLocation (Day TBD)
 * - goOnline       (Day TBD)
 * - goOffline      (Day TBD)
 */
module.exports = {
  register,
};
