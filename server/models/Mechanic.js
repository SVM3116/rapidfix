/**
 * ============================================================
 * FILE: server/models/Mechanic.js
 * ============================================================
 *
 * WHAT IS THIS FILE?
 * This defines the schema (shape) for a Mechanic document in MongoDB.
 * A Mechanic is the person who provides roadside repair services.
 * (Like an "Uber Driver" or "Swiggy Delivery Partner")
 *
 * WHO IS A "MECHANIC" IN RAPIDFIX?
 * A Mechanic is a verified, skilled professional who:
 * - Registers on the app with their skills and documents
 * - Gets approved by the RapidFix admin
 * - Receives service requests from stranded users
 * - Travels to the user's location and fixes the vehicle
 * - Gets paid and receives a Trust Score rating
 *
 * KEY DIFFERENCE FROM UBER DRIVER:
 * Uber driver just drives. RapidFix mechanic has:
 * - Specific SKILLS (not all can do towing or battery replacement)
 * - DOCUMENT VERIFICATION before going live
 * - TRUST SCORE (multi-dimensional, not just stars)
 * - Real-time LOCATION broadcasting (so users see them on map)
 *
 * HOW TO READ THIS FILE:
 * 1. DocumentSchema — shape of each uploaded document
 * 2. LocationSchema — GeoJSON point for GPS coordinates
 * 3. TrustScoreSummarySchema — embedded trust score summary
 * 4. MechanicSchema — the full mechanic document
 * 5. Indexes — for fast search
 * 6. Export
 * ============================================================
 */

const mongoose = require('mongoose');

// ─────────────────────────────────────────────────────────────────────────────
// SUB-SCHEMA 1: Document Upload
// ─────────────────────────────────────────────────────────────────────────────
/**
 * WHY DOCUMENT VERIFICATION?
 * RapidFix lets mechanics work with real customers on roads.
 * To ensure safety, every mechanic must submit identity documents.
 * The admin reviews and approves/rejects them.
 *
 * COMPARISON:
 * Uber requires: driving licence, vehicle registration, insurance, photo
 * Swiggy requires: Aadhar, PAN, bank account, vehicle type
 * RapidFix requires: Aadhar, optional PAN, mechanic certificate (skill proof)
 *
 * Each uploaded file gets one entry in this sub-schema.
 */
const DocumentSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: [
      'aadhar',
      'pan',
      'driving_licence',
      'mechanic_certificate',
      'workshop_photo',
      'toolkit_photo',
      'police_clearance',
      'other',
    ],
    required: true,
    // 'aadhar'               — mandatory identity proof
    // 'pan'                  — optional, needed for tax when earnings > ₹50,000/year
    // 'driving_licence'      — needed if mechanic uses their own vehicle to travel
    // 'mechanic_certificate' — proof of skill (ITI, NSDC certificate, etc.)
    // 'workshop_photo'       — proof of physical workshop / service location
    // 'toolkit_photo'        — inspection of mobile emergency tools & equipment
    // 'police_clearance'     — state police background verification certificate
    // 'other'                — insurance, vehicle registration, etc.
  },

  fileUrl: {
    type: String,
    required: true,
    // URL of the uploaded file stored on the server
    // Example: "/uploads/documents/aadhar_64abc123.pdf"
    // Multer (set up on Day 4) handles the actual file upload
  },

  uploadedAt: {
    type: Date,
    default: Date.now,
    // When the mechanic uploaded this document
  },

  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
    // 'pending'  — admin hasn't reviewed yet
    // 'approved' — admin verified it's legitimate
    // 'rejected' — admin rejected (blurry photo, expired document, etc.)
  },

  verifiedAt: {
    type: Date,
    // When admin approved or rejected this document
  },

  rejectionNote: {
    type: String,
    // If rejected, admin writes WHY: "Document is blurry, please re-upload"
    // This note is shown to the mechanic so they know what to fix
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// SUB-SCHEMA 2: GeoJSON Point Location
// ─────────────────────────────────────────────────────────────────────────────
/**
 * WHAT IS GEOJSON?
 * GeoJSON is a standard format for storing geographical data in JSON.
 * MongoDB uses this format for its geospatial queries.
 *
 * WHY DO WE NEED THIS?
 * To answer: "Which mechanics are within 5km of this stranded user?"
 * MongoDB's $near query works ONLY with GeoJSON Point format.
 *
 * FORMAT:
 * { type: "Point", coordinates: [77.6245, 12.9352] }
 *              longitude ↗         ↗ latitude
 * NOTE: LONGITUDE comes FIRST — opposite of Google Maps (lat, lng)!
 *
 * REAL EXAMPLE:
 * Bengaluru city center: [77.5946, 12.9716]
 * Koramangala:           [77.6245, 12.9352]
 */
const GeoPointSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['Point'],   // Must be exactly "Point" for MongoDB GeoJSON
    default: 'Point',
  },
  coordinates: {
    type: [Number],    // [longitude, latitude]
    required: true,
    // Validation: longitude must be -180 to 180, latitude must be -90 to 90
    validate: {
      validator: function (v) {
        return (
          v.length === 2 &&        // Must have exactly 2 numbers
          v[0] >= -180 && v[0] <= 180 &&  // Valid longitude range
          v[1] >= -90  && v[1] <= 90      // Valid latitude range
        );
      },
      message: 'Coordinates must be [longitude, latitude] with valid ranges',
    },
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// SUB-SCHEMA 3: Trust Score Summary (Embedded)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * WHY EMBED THE TRUST SCORE ON MECHANIC?
 *
 * The full Trust Score history is stored in a separate TrustScore collection
 * (one document per completed job rating).
 *
 * But we ALSO embed a summary here because:
 * When showing "nearby mechanics" on the map, we need to display their
 * rating star instantly. Fetching from TrustScore collection every time
 * would be slow. This summary is updated each time a new rating arrives.
 *
 * ANALOGY:
 * The TrustScore collection = your exam answer sheets (raw data)
 * This embedded summary = your marksheet (calculated total)
 * Both exist — you calculate the marksheet FROM the answer sheets.
 *
 * TRUST LEVELS (like loyalty tiers):
 * Bronze   → 0–50 completed jobs
 * Silver   → 51–200 jobs + rating ≥ 3.5
 * Gold     → 201–500 jobs + rating ≥ 4.0
 * Platinum → 500+ jobs + rating ≥ 4.5
 */
const TrustScoreSummarySchema = new mongoose.Schema({
  overall: {
    type: Number,
    default: 0,
    min: 0,
    max: 5,
    // Weighted average of all ratings
    // Formula: (punctuality*0.3 + quality*0.4 + professionalism*0.3)
  },

  totalRatings: {
    type: Number,
    default: 0,
    // How many times this mechanic has been rated
  },

  responseRate: {
    type: Number,
    default: 100,
    min: 0,
    max: 100,
    // % of service requests they accepted (vs ignored/rejected)
    // LOW response rate = mechanic is being picky or offline often
    // Affects their position in search results
  },

  completionRate: {
    type: Number,
    default: 100,
    min: 0,
    max: 100,
    // % of accepted jobs they actually completed (vs abandoned mid-way)
    // CRITICAL metric — abandoning a stranded user is serious
  },

  onTimeRate: {
    type: Number,
    default: 100,
    min: 0,
    max: 100,
    // % of jobs where mechanic arrived within the estimated time
    // Calculated by: arrivedAt <= (acceptedAt + estimatedArrivalMin)
  },

  trustLevel: {
    type: String,
    enum: ['Bronze', 'Silver', 'Gold', 'Platinum'],
    default: 'Bronze',
    // Badge shown on mechanic's profile and on map card
    // Helps users choose: Platinum mechanic > Bronze mechanic
  },

  lastUpdated: {
    type: Date,
    default: Date.now,
    // When this summary was last recalculated
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// SUB-SCHEMA 4: Bank Account
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Mechanics earn money from completed jobs.
 * They can withdraw earnings to their bank account or UPI.
 * This stores their payout details.
 *
 * COMPARISON: Swiggy Delivery Partner stores bank details similarly.
 */
const BankAccountSchema = new mongoose.Schema({
  accountNumber: {
    type: String,
    trim: true,
    // 11-16 digit bank account number
  },

  ifscCode: {
    type: String,
    uppercase: true,
    trim: true,
    // Indian Financial System Code — identifies the bank branch
    // Example: "SBIN0001234" (SBI, specific branch)
  },

  bankName: {
    type: String,
    trim: true,
    // Example: "State Bank of India", "HDFC Bank"
  },

  accountHolderName: {
    type: String,
    trim: true,
    // Must match the name on the bank account exactly
  },

  isVerified: {
    type: Boolean,
    default: false,
    // Admin verifies bank account before first payout
    // After verification, withdrawals are processed automatically
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// MAIN SCHEMA: Mechanic
// ─────────────────────────────────────────────────────────────────────────────
const MechanicSchema = new mongoose.Schema(
  {
    // ── SECTION 1: IDENTITY (same base as User) ───────────────────────────────
    name: {
      type: String,
      // NOT required at OTP login — mechanic fills this during registration form
      default: '',
      trim: true,
    },

    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      unique: true,
      trim: true,
      // Primary login method — Firebase OTP
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      // Optional — for payout receipts and admin communication
    },

    profilePhoto: {
      type: String,
      // URL of uploaded profile photo
      // Users see this photo when a mechanic accepts their request
    },

    firebaseUID: {
      type: String,
      unique: true,
      sparse: true,
      // Mechanic's Firebase Authentication unique ID
    },

    role: {
      type: String,
      enum: ['mechanic'],
      default: 'mechanic',
      // Mechanics are always role: 'mechanic'
      // This distinguishes them from regular users in the database
    },

    // ── SECTION 2: PROFESSIONAL DETAILS ──────────────────────────────────────
    /**
     * SKILLS ARRAY — The most important part of matching.
     *
     * When a user submits a service request with issueType: 'battery_jumpstart',
     * the system finds nearby mechanics who have 'battery_jumpstart' in their skills.
     *
     * A mechanic can have multiple skills:
     * skills: ['puncture_repair', 'battery_jumpstart', 'fuel_delivery']
     */
    skills: {
      type: [String],
      enum: [
        'puncture_repair',     // Fix flat tires, replace tubes
        'battery_jumpstart',   // Jump-start dead battery with cables
        'battery_replacement', // Install a new battery
        'fuel_delivery',       // Bring fuel to stranded vehicle
        'engine_repair',       // Basic engine diagnostics and repair
        'towing',              // Tow vehicle to a workshop
        'overheating',         // Radiator, coolant, fan issues
        'key_unlock',          // Open locked vehicle
        'electrical_repair',   // Wiring, alternator, fuse issues
        'general',             // General minor repairs
        'other',               // Other emergency breakdown issues
      ],
      default: [],
      // Skills are empty at OTP login — filled during registration (Day 7)
      // Validation (at least 1 skill) is done in mechanicController.register
    },

    experienceYears: {
      type: Number,
      default: 0,
      min: 0,
      max: 75,
      // Self-reported years of experience
      // Example: 5 means "5 years as a mechanic"
    },

    languagesSpoken: {
      type: [String],
      default: ['Kannada', 'Hindi'],
      // Example: ['Kannada', 'Hindi', 'English']
      // Users can filter mechanics by language they speak
    },

    shopName: {
      type: String,
      trim: true,
      // Optional: "Shiva Auto Works", "Kumar Car Care"
      // Shown on mechanic's profile — gives users confidence
    },

    workshopName: {
      type: String,
      trim: true,
      // Synonymous with shopName for enterprise administrative query compatibility
    },

    shopAddress: {
      type: String,
      // Their garage/workshop address
      // Not their real-time location — this is their base location
    },

    address: {
      type: String,
      // Base garage/workshop address
    },

    // ── SECTION 3: DOCUMENTS ──────────────────────────────────────────────────
    /**
     * Array of uploaded documents.
     * Each document goes through: pending → approved/rejected
     * Mechanic cannot go live until admin approves required documents.
     */
    documents: [DocumentSchema],

    // Individual document numbers for easy reference (without opening files)
    aadharNumber: {
      type: String,
      trim: true,
      // 12-digit Aadhar number
      // Example: "1234 5678 9012" or "123456789012"
    },

    panNumber: {
      type: String,
      uppercase: true,
      trim: true,
      // 10-character PAN: "ABCDE1234F"
      // Optional — required only if annual earnings > ₹50,000
    },

    drivingLicenceNo: {
      type: String,
      trim: true,
      // Required if mechanic travels using their own vehicle
    },

    // ── SECTION 4: VERIFICATION STATUS ───────────────────────────────────────
    /**
     * VERIFICATION FLOW:
     * 1. Mechanic registers → verificationStatus: 'pending'
     * 2. Admin reviews documents
     * 3. If all good → verificationStatus: 'approved', isVerified: true
     * 4. Mechanic can now go online and receive requests
     *
     * COMPARISON:
     * Uber: background check + vehicle inspection before driving
     * RapidFix: document review + skill verification before going live
     */
    verificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'suspended'],
      default: 'pending',
      // 'pending'   — just registered, waiting for admin review
      // 'approved'  — cleared to work
      // 'rejected'  — documents invalid or failed background check
      // 'suspended' — was approved but suspended for policy violation
    },

    isVerified: {
      type: Boolean,
      default: false,
      // Quick flag — true only when verificationStatus is 'approved'
      // Used in every query to filter out unverified mechanics
    },

    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      // ObjectId of the admin user who approved this mechanic
      // 'ref: User' means we can "populate" (join) to get admin's name
    },

    verifiedAt: {
      type: Date,
      // When verification was completed
    },

    rejectionReason: {
      type: String,
      trim: true,
      // Clear explanation provided by admin if application is rejected
    },

    adminNote: {
      type: String,
      trim: true,
      // Internal review notes from operations moderation team
    },

    // ── SECTION 5: REAL-TIME LOCATION & AVAILABILITY ──────────────────────────
    /**
     * MOST CRITICAL SECTION — Powers the map feature.
     *
     * When a user's vehicle breaks down, the app queries:
     * "Find all mechanics within 10km who are online, verified,
     * and have 'puncture_repair' in their skills"
     *
     * This requires:
     * 1. currentLocation stored as GeoJSON Point (for $near query)
     * 2. A 2dsphere INDEX on currentLocation (for fast geo queries)
     * 3. isOnline: true (mechanic has app open)
     * 4. isOnDuty: false (mechanic is not currently on another job)
     *
     * REAL-TIME UPDATE:
     * The mobile app sends the mechanic's GPS coordinates every 10 seconds.
     * The server updates currentLocation in MongoDB each time.
     * The user sees the mechanic's dot moving on the map (via Socket.IO).
     */
    currentLocation: {
      type: GeoPointSchema,
      // Updated every 10 seconds when mechanic is online
      // Example: { type: "Point", coordinates: [77.6245, 12.9352] }
    },

    lastLocationAt: {
      type: Date,
      // When GPS was last received from mechanic's phone
      // If lastLocationAt is > 5 minutes ago, consider them offline
    },

    serviceRadius: {
      type: Number,
      default: 10,
      min: 1,
      max: 50,
      // How far (km) the mechanic is willing to travel for a job
      // Default: 10km. A mechanic can increase this to get more jobs.
    },

    isOnline: {
      type: Boolean,
      default: false,
      // true = mechanic opened the app and is available for requests
      // false = mechanic closed the app
      // Toggled by: mechanic pressing the "Go Online" button in app
    },

    isOnDuty: {
      type: Boolean,
      default: false,
      // true = mechanic is currently serving a customer (busy)
      // false = mechanic is online but free for a new request
      // Changes to true when they accept a request, false when job completes
    },

    // ── Day 37: Real-Time Concurrency, Lease & Accounting Fields ───────────
    activeJobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ServiceRequest',
      default: null,
      index: true,
      // References the currently active service request to prevent double-assignments
    },

    assignmentAttemptId: {
      type: String,
      default: null,
      index: true,
      // Unique UUID for the specific assignment/claim attempt to prevent stale rollbacks
    },

    reservationExpiresAt: {
      type: Date,
      default: null,
      index: true,
      // Time-bounded lease expiry (15s) for in-flight reservation recovery
    },

    processedJobIds: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ServiceRequest',
      index: true,
      // Idempotent completion ledger ensuring totalJobsDone increments exactly once
    }],

    fcmToken: {
      type: String,
      default: null,
      trim: true,
      // Firebase Cloud Messaging token — for push notifications
      // When a new service request arrives, we send a push notification
      // to this token: "New request near you — 2km away, flat tire"
      // Updated every time mechanic opens the app (tokens can change)
    },

    fcmUpdatedAt: {
      type: Date,
      default: null,
    },

    // ── SECTION 6: MECHANIC'S OWN VEHICLE(S) ──────────────────────────────────
    /**
     * The recovery vehicles the mechanic uses to travel to and service customers.
     * Supports multiple vehicle selection (e.g. Motorcycle, Scooter, Service Van, Recovery Truck).
     */
    ownVehicleTypes: {
      type: [String],
      enum: ['bike', 'scooter', 'car', 'truck', 'auto', 'cycle'],
      default: ['bike'],
    },

    ownVehicleType: {
      type: String,
      enum: ['bike', 'scooter', 'car', 'truck', 'auto', 'cycle'],
      default: 'bike',
      // Primary vehicle retained for backward compatibility
    },

    ownVehicleNumber: {
      type: String,
      trim: true,
      uppercase: true,
      // Their registration plate: "KA-01-AB-1234"
    },

    ownVehicleModel: {
      type: String,
      trim: true,
      // Example: "Honda Activa", "Tata Ace (mini truck)"
    },

    // ── SECTION 7: EARNINGS ───────────────────────────────────────────────────
    /**
     * Payment tracking — how much has this mechanic earned?
     * Like Uber Driver's earnings dashboard.
     */
    totalEarnings: {
      type: Number,
      default: 0,
      // Lifetime earnings in Indian Rupees (₹)
      // Increased by finalFare every time a job completes
    },

    withdrawableBalance: {
      type: Number,
      default: 0,
      // Amount available to withdraw right now
      // Earnings are credited here after 24-hour hold period
    },

    bankAccount: BankAccountSchema, // Bank details for payout

    upiId: {
      type: String,
      trim: true,
      // Alternative to bank transfer
      // Example: "mechanic@upi" or "9876543210@paytm"
    },

    // ── SECTION 8: TRUST SCORE SUMMARY ────────────────────────────────────────
    /**
     * Pre-calculated trust score summary.
     * Full history is in TrustScore collection.
     * This is the "quick lookup" version for displaying on map and search.
     *
     * Updated every time a new rating is submitted via a background job.
     */
    trustScore: TrustScoreSummarySchema,

    // ── SECTION 9: JOB STATS ──────────────────────────────────────────────────
    totalJobsDone: {
      type: Number,
      default: 0,
      // Total successfully completed jobs
    },

    totalJobsCancelled: {
      type: Number,
      default: 0,
      // Jobs they accepted but then cancelled
      // HIGH value = warning sign, may affect trust level
    },

    avgResponseTimeSeconds: {
      type: Number,
      default: 0,
      // Average time (in seconds) from receiving request to accepting it
      // Faster response = better for users = higher in search results
    },
  },

  { timestamps: true } // Adds createdAt and updatedAt automatically
);

// ─────────────────────────────────────────────────────────────────────────────
// INDEXES
// ─────────────────────────────────────────────────────────────────────────────

// GEOSPATIAL INDEX — THE MOST IMPORTANT ONE
/**
 * '2dsphere' index enables MongoDB's geospatial queries:
 *   $near     — find mechanics near a point (sorted by distance)
 *   $geoWithin — find mechanics within a polygon/circle
 *
 * WITHOUT THIS INDEX: geo queries will fail with an error.
 * WITH THIS INDEX: "find mechanics within 5km" runs in milliseconds.
 *
 * This is what powers the map — when user sends their location,
 * MongoDB uses this index to find nearby mechanics instantly.
 */
MechanicSchema.index({ currentLocation: '2dsphere' });

// NOTE: phone and firebaseUID are NOT re-indexed here because
// they have 'unique: true' in the schema — that already creates indexes.
// Only define .index() for fields that are NOT marked unique.

// Filter: only show verified + online mechanics
MechanicSchema.index({ isVerified: 1, isOnline: 1, isOnDuty: 1 });

// KYC verification queue & admin status filtering: equality filter + reverse chronological sort
MechanicSchema.index({ verificationStatus: 1, createdAt: -1 });

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Creates "mechanics" collection in MongoDB.
 * Other files import this with:
 *   const Mechanic = require('./models/Mechanic');
 */
module.exports = mongoose.model('Mechanic', MechanicSchema);
