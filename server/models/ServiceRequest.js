/**
 * ============================================================
 * FILE: server/models/ServiceRequest.js
 * ============================================================
 *
 * WHAT IS THIS FILE?
 * This defines the schema for a ServiceRequest — the actual "job"
 * created when a user calls for roadside help.
 *
 * REAL WORLD COMPARISON:
 * ┌─────────────┬──────────────────────────────────────────────┐
 * │ App         │ Equivalent to ServiceRequest                  │
 * ├─────────────┼──────────────────────────────────────────────┤
 * │ Uber        │ A "Trip" — from booking to drop-off           │
 * │ Swiggy      │ An "Order" — from placing to delivery         │
 * │ RapidFix    │ A "Service Request" — breakdown to repair done│
 * └─────────────┴──────────────────────────────────────────────┘
 *
 * WHAT MAKES RAPIDFIX DIFFERENT FROM UBER:
 * 1. Issue Type — user tells WHAT is wrong with the vehicle
 * 2. Vehicle Snapshot — copy of user's vehicle details at request time
 * 3. Arrival OTP — like Swiggy's delivery OTP, mechanic can't fake "arrived"
 * 4. Fare Breakdown — labor + parts separately (not fixed like Uber fare)
 * 5. Broadcast tracking — which mechanics received/rejected this request
 * 6. Multi-dimensional rating — rate punctuality, quality, professionalism
 *
 * THE STATUS LIFECYCLE (most important concept):
 *
 *   pending → accepted → en_route → arrived → in_progress → completed
 *     ↓           ↓                                              ↓
 *  expired     cancelled                                    (rating phase)
 *
 * Each status change triggers:
 * - A push notification to the user (via FCM)
 * - A real-time Socket.IO event (for live map update)
 * - A timestamp recorded (for analytics)
 *
 * HOW TO READ THIS FILE:
 * 1. UserLocationSchema — where the user is stranded
 * 2. VehicleSnapshotSchema — copy of user's vehicle details
 * 3. FareSchema — payment breakdown
 * 4. RatingSchema — after-job rating fields
 * 5. ServiceRequestSchema — the main schema
 * 6. Indexes and Export
 * ============================================================
 */

const mongoose = require('mongoose');

// ─────────────────────────────────────────────────────────────────────────────
// SUB-SCHEMA 1: User Location (where the user is stranded)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * This stores EXACTLY where the user's vehicle broke down.
 * It has both:
 * - Coordinates (for math: calculating distance to mechanic)
 * - Text address (for display: showing the user where they are)
 *
 * WHY SEPARATE FROM USER'S SAVED LOCATIONS?
 * The user might break down somewhere they've never been before.
 * The breakdown location is captured in real-time from GPS.
 */
const UserLocationSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['Point'],
    default: 'Point',
    // GeoJSON requirement — must be exactly "Point"
  },

  coordinates: {
    type: [Number],
    required: true,
    // [longitude, latitude] — note: longitude FIRST!
    // Example: [77.6245, 12.9352] = Koramangala, Bangalore
  },

  address: {
    type: String,
    // Full text address (from reverse geocoding API)
    // Example: "27, 5th Cross Road, Koramangala 5th Block, Bengaluru"
  },

  landmark: {
    type: String,
    // User can add a landmark to help mechanic find them
    // Example: "Near Shell Petrol Pump, opposite to KFC"
    // Very useful when GPS is approximate
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// SUB-SCHEMA 2: Vehicle Snapshot
// ─────────────────────────────────────────────────────────────────────────────
/**
 * WHY "SNAPSHOT"?
 * When the request is created, we COPY the user's vehicle details here.
 *
 * REASON: If the user later edits their vehicle info in profile,
 * we don't want the old request to show wrong vehicle details.
 * The snapshot freezes the vehicle info at the moment of the request.
 *
 * ANALOGY: Like an invoice — it records the price at time of purchase,
 * not the current price (which may have changed).
 *
 * MECHANIC USES THIS TO:
 * - Know what to expect ("It's a Red Maruti Swift, KA-01-MF-1234")
 * - Bring the right parts ("It's a 2019 petrol car, need correct fuel type")
 * - Identify the car at the breakdown spot
 */
const VehicleSnapshotSchema = new mongoose.Schema({
  make: { type: String, default: '' },           // "Maruti"
  model: { type: String, default: '' },          // "Swift" / "Splendor" / "Activa"
  year: { type: Number },                        // 2019
  color: { type: String, default: '' },          // "Red"
  registrationNo: { type: String, uppercase: true, trim: true, default: '' }, // "KA-04-MB-1234"
  vehicleCategory: { 
    type: String, 
    enum: ['bike', 'scooter', 'car', 'suv', 'other'], 
    default: 'bike' 
  },
  vehiclePlatePhoto: { type: String, default: null }, // URL to photo clearly showing vehicle & registration number plate
  fuelType: { type: String, default: 'petrol' },       // "petrol"
});

// ─────────────────────────────────────────────────────────────────────────────
// SUB-SCHEMA 2.5: Cash Remittance Entry Schema (Auditable Remittance Ledger)
// ─────────────────────────────────────────────────────────────────────────────
const RemittanceEntrySchema = new mongoose.Schema({
  entryId: { type: String, required: true },
  amount: { type: Number, required: true, min: 0 },
  remittedAt: { type: Date, default: Date.now },
  remittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Mechanic' },
  method: {
    type: String,
    enum: ['cash_deposit', 'bank_transfer', 'admin_adjustment'],
    default: 'cash_deposit',
  },
  reference: { type: String, default: '' },
  notes: { type: String, default: '' },
  isVerified: { type: Boolean, default: false },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  verifiedAt: { type: Date, default: null },
});

// ─────────────────────────────────────────────────────────────────────────────
// SUB-SCHEMA 3: Fare / Payment
// ─────────────────────────────────────────────────────────────────────────────
/**
 * HOW PAYMENT WORKS IN RAPIDFIX:
 * 1. When request is created → estimatedFare is shown to user
 *    (calculated based on: issue type, distance, time of day)
 * 2. After job is done → mechanic enters finalFare
 *    (may be higher if extra parts were needed)
 * 3. User pays via their preferred method
 * 4. RapidFix takes a small platform fee, mechanic gets the rest
 *
 * BREAKDOWN EXAMPLE:
 * Labor charge:    ₹200 (mechanic's time)
 * Parts charge:    ₹350 (new inner tube for puncture)
 * Convenience fee: ₹30  (platform fee = 8% of labor)
 * Discount:        ₹0
 * ─────────────────
 * Total:           ₹580
 */
const FareSchema = new mongoose.Schema({
  estimatedFare: {
    type: Number,
    default: 0,
    // ₹ amount shown to user BEFORE job starts
    // This is an estimate — final amount may differ
  },

  finalFare: {
    type: Number,
    default: 0,
    // ₹ amount AFTER job is done
    // Set by mechanic when marking job as complete
  },

  fareBreakdown: {
    laborCharge: { type: Number, default: 0 },
    // Mechanic's time and effort

    partsCharge: { type: Number, default: 0 },
    // Cost of any parts used (tube, battery, oil, etc.)

    convenienceFee: { type: Number, default: 0 },
    // RapidFix platform fee (e.g., convenienceFee / platformFee)

    platformFee: { type: Number, default: 0 },
    // RapidFix vehicle-tier dynamic platform fee (e.g. 7% Bike, 8% Scooter, 10% Car, 12% SUV)

    platformFeeRate: { type: Number, default: 0.10 },
    // Vehicle-tier fee multiplier (0.07 for Bike, 0.08 for Scooter, 0.10 for Car, 0.12 for SUV)

    taxableAmount: { type: Number, default: 0 },
    // Taxable service supply = gross work subtotal + platform fee

    gst: { type: Number, default: 0 },
    // Statutory GST 18%

    cgst: { type: Number, default: 0 },
    // Central GST 9%

    sgst: { type: Number, default: 0 },
    // State GST 9%

    discount: { type: Number, default: 0 },
    // Promotional discount applied (coupon, first-time user, etc.)

    tip: { type: Number, default: 0 },
    // Optional partner gratuity / tip added by customer (100% pass-through)

    // RF-FIN-01 Decision 1: Mechanic Commission & Net Take-Home (Labor Only)
    mechanicCommission: { type: Number, default: 0 },
    mechanicCommissionRate: { type: Number, default: 0.15 },
    netMechanicPayout: { type: Number, default: 0 },
  },

  // RF-FIN-01 Decision 2: Cash Collection & Auditable Remittance Ledger
  cashCollected: { type: Number, default: 0 },
  platformRevenueObligation: { type: Number, default: 0 }, // Platform tech fee + 15% labor commission
  taxRemittanceObligation: { type: Number, default: 0 },    // Statutory GST liability
  platformSettlementObligation: { type: Number, default: 0 }, // Total cash remittance due to platform
  amountRemitted: { type: Number, default: 0 },             // Amount remitted by partner
  amountVerified: { type: Number, default: 0 },             // Amount verified by admin
  unappliedCredit: { type: Number, default: 0 },            // Over-remittance credit
  settlementStatus: {
    type: String,
    enum: ['not_recorded', 'collected', 'partially_settled', 'settled'],
    default: 'not_recorded',
  },
  settlementLedger: {
    type: [RemittanceEntrySchema],
    default: [],
  },

  paymentMethod: {
    type: String,
    enum: ['cash', 'upi', 'wallet'],
    default: 'cash',
    // 'cash'   — user pays mechanic in cash at the spot
    // 'upi'    — user scans mechanic's QR code
    // 'wallet' — deducted from user's in-app wallet balance
  },

  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending',
    // 'pending'  — job done but payment not confirmed yet
    // 'paid'     — payment received and confirmed
    // 'failed'   — payment attempted but failed
    // 'refunded' — job cancelled, refund issued to user
  },

  paymentCollectedAt: {
    type: Date,
    // Timestamp when payment was confirmed
  },

  isSimulatedPayment: {
    type: Boolean,
    default: false,
    // Academic demo simulation flag
  },

  paymentSimulationNote: {
    type: String,
    default: '',
    // E.g. 'Academic Demo Simulation'
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// SUB-SCHEMA 4: Rating
// ─────────────────────────────────────────────────────────────────────────────
/**
 * After a job completes, both parties rate each other.
 * This schema is used twice in ServiceRequest:
 *   userRating    — user rates the mechanic (4 sub-scores)
 *   mechanicRating — mechanic rates the user (simple)
 *
 * WHY MULTIPLE SUB-SCORES?
 * Uber only asks for 1 star rating → hard to know WHY it's low.
 * RapidFix asks 4 specific questions for mechanic rating:
 *   - Did they arrive on time? (punctuality)
 *   - Were they polite and professional? (professionalism)
 *   - Did they actually fix the problem? (workQuality)
 *   - Was the fare reasonable? (fairPricing)
 *
 * This helps mechanics improve: "I have 4.8 quality but 3.2 punctuality
 * — I need to arrive faster"
 *
 * These sub-scores are averaged into the Trust Score.
 */
const RatingSchema = new mongoose.Schema({
  rating: {
    type: Number,
    min: 1,
    max: 5,
    // Overall star rating: 1 to 5
  },

  // Sub-ratings (only for user rating of mechanic — not for mechanic's rating of user)
  punctuality: {
    type: Number,
    min: 1,
    max: 5,
    // Did mechanic arrive within the estimated time?
  },

  professionalism: {
    type: Number,
    min: 1,
    max: 5,
    // Was mechanic polite? Did they explain the problem clearly?
  },

  workQuality: {
    type: Number,
    min: 1,
    max: 5,
    // Was the vehicle problem actually fixed properly?
  },

  fairPricing: {
    type: Number,
    min: 1,
    max: 5,
    // Was the price charged fair and transparent?
  },

  comment: {
    type: String,
    maxlength: 500,
    // Optional written review
    // Example: "Very professional, fixed my flat tire in 10 minutes!"
  },

  ratedAt: {
    type: Date,
    // When the rating was submitted
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// SUB-SCHEMA 5: Request Media (Images, Videos, and Audio Notes)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Attached breakdown evidence (photos, video footage, voice recordings).
 * Follows the same pattern as Mechanic DocumentSchema:
 * - mediaType: 'image' | 'video' | 'audio'
 * - fileUrl: '/uploads/request_media-...'
 */
const RequestMediaSchema = new mongoose.Schema({
  mediaType: {
    type: String,
    enum: ['image', 'video', 'audio'],
    required: true,
  },
  fileUrl: {
    type: String,
    required: true,
  },
  fileName: {
    type: String,
    default: '',
  },
  fileSize: {
    type: Number,
    default: 0,
  },
  uploadedAt: {
    type: Date,
    default: Date.now,
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// SUB-SCHEMA 6: Fuel Delivery Details (Emergency fuel canister dispatch)
// ─────────────────────────────────────────────────────────────────────────────
const FuelDeliveryDetailsSchema = new mongoose.Schema({
  fuelType: {
    type: String,
    enum: ['petrol', 'diesel'],
    default: 'petrol',
  },
  quantityLitres: {
    type: Number,
    enum: [3, 5, 10],
    default: 5,
  },
  fuelCostPerLitre: {
    type: Number,
    default: 102,
  },
  fuelCostTotal: {
    type: Number,
    default: 510,
  },
  deliveryFee: {
    type: Number,
    default: 250,
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// MAIN SCHEMA: ServiceRequest
// ─────────────────────────────────────────────────────────────────────────────
const ServiceRequestSchema = new mongoose.Schema(
  {
    // ── SECTION 1: WHO IS INVOLVED ─────────────────────────────────────────────
    /**
     * References to other collections.
     * mongoose.Schema.Types.ObjectId is MongoDB's unique ID format.
     * 'ref: ...' enables "population" — fetching the full object instead of just the ID.
     *
     * Example:
     *   userId: ObjectId("64abc123...")  → can populate → get full User object
     */
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      // Who sent the request (the stranded user)
    },

    mechanicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Mechanic',
      default: null,
      // Which mechanic accepted the request
      // null = not yet assigned (request is still 'pending')
      // Gets filled when a mechanic taps "Accept"
    },

    // ── Day 37: Real-Time Concurrency, Attempt Tracking & Accounting Fields ──
    assignmentAttemptId: {
      type: String,
      default: null,
      index: true,
      // Unique UUID for the specific assignment/claim attempt to prevent stale rollbacks
    },

    metricSettlementStatus: {
      type: String,
      enum: ['unsettled', 'pending_increment', 'applied'],
      default: 'unsettled',
      index: true,
      // Recoverable accounting state machine ensuring mechanic totalJobsDone increments exactly once
    },

    // ── SECTION 2: STATUS ─────────────────────────────────────────────────────
    /**
     * THE STATUS LIFECYCLE — most important field to understand.
     *
     * Think of it like tracking an Uber ride:
     * "Looking for driver" → "Driver accepted" → "Driver on the way"
     * → "Driver arrived" → "Trip started" → "Trip ended"
     *
     * For RapidFix:
     * 'pending'     → Request sent, searching for mechanics within radius
     * 'accepted'    → A mechanic tapped "Accept" — they are assigned
     * 'en_route'    → Mechanic confirmed they are on their way
     * 'arrived'     → Mechanic pressed "I've Arrived" button
     *                 → OTP is sent to user's phone
     * 'in_progress' → User entered OTP → mechanic started working
     * 'completed'   → Mechanic pressed "Job Done" → payment screen shown
     * 'cancelled'   → User or mechanic cancelled (cancellation fee may apply)
     * 'expired'     → No mechanic accepted within 5 minutes → auto-cancelled
     */
    status: {
      type: String,
      enum: [
        'pending',
        'accepted',
        'en_route',
        'arrived',
        'in_progress',
        'payment_pending',
        'completed',
        'cancelled',
        'expired',
      ],
      default: 'pending',
    },

    // ── SECTION 3: ISSUE DETAILS ───────────────────────────────────────────────
    /**
     * What went wrong with the vehicle?
     * This is used to:
     * 1. Match with mechanics who have that specific skill
     * 2. Calculate estimated fare
     * 3. Show the mechanic what to expect before arriving
     */
    issueType: {
      type: String,
      required: [true, 'Issue type is required'],
      enum: [
        'puncture_repair',
        'battery_jumpstart',
        'battery_replacement',
        'fuel_delivery',
        'engine_repair',
        'towing',
        'overheating',
        'key_unlock',
        'electrical_repair',
        'general',
        'other',
      ],
      // Must match one of the mechanic's skills for the mechanic to appear in results
    },

    issueDescription: {
      type: String,
      maxlength: 1000,
      // User's own words: "My car won't start and there's a clicking sound"
      // Optional — gives mechanic more context
    },

    // Structured breakdown media: images, videos, audio notes
    issueMedia: {
      type: [RequestMediaSchema],
      default: [],
    },

    // Dedicated audio voice note URL (recorded via microphone)
    issueAudio: {
      type: String,
      default: null,
    },

    issuePhotos: {
      type: [String],
      default: [],
      // Array of photo URLs uploaded by user
      // Example: ["/uploads/issues/photo1.jpg", "/uploads/issues/photo2.jpg"]
      // Mechanic sees these photos when deciding whether to accept
    },

    urgencyLevel: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
      // 'critical' — person is alone at night on a highway → prioritized in search
      // 'low'      — car in a parking lot, not urgent
    },

    // Fuel Delivery details (populated if issueType === 'fuel_delivery')
    fuelDeliveryDetails: {
      type: FuelDeliveryDetailsSchema,
      default: null,
    },

    // ── SECTION 4: VEHICLE SNAPSHOT ────────────────────────────────────────────
    vehicleSnapshot: VehicleSnapshotSchema,
    vehiclePlatePhoto: {
      type: String,
      default: null,
      // Dedicated URL to vehicle & number plate photo for fast query and display
    },
    // Copy of user's vehicle at time of request
    // (explained in VehicleSnapshotSchema above)

    // ── SECTION 5: LOCATION ────────────────────────────────────────────────────
    userLocation: {
      type: UserLocationSchema,
      required: true,
      // Where the user is stranded — captured from GPS at time of request
    },

    mechanicLocationAtAccept: {
      // Where the mechanic was when they pressed "Accept"
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: [Number],
      // Used to calculate: how far away was the mechanic when they accepted?
      // Also used to verify the mechanic actually traveled toward the user
    },

    distanceKm: {
      type: Number,
      // Calculated when mechanic accepts: km between mechanic and user
      // Used for: estimated arrival time, platform analytics
    },

    estimatedArrivalMin: {
      type: Number,
      // Estimated minutes for mechanic to reach user
      // Shown to user: "Mechanic is 4.2 km away, ETA: 12 minutes"
    },

    // ── SECTION 6: ARRIVAL OTP ─────────────────────────────────────────────────
    /**
     * THE ARRIVAL OTP — RapidFix's anti-fraud feature.
     *
     * PROBLEM IT SOLVES:
     * Without OTP, a mechanic could press "I've Arrived" while sitting
     * at home and still get paid. This is called "ghost arrival" fraud.
     *
     * HOW IT WORKS:
     * 1. Mechanic presses "I've Arrived" button
     * 2. Server generates a 4-digit OTP and sends it to USER's phone (via MSG91 SMS)
     * 3. User reads the OTP to the mechanic (or types it in mechanic's app)
     * 4. Mechanic enters the OTP in their app
     * 5. Server verifies — only then does status change to 'in_progress'
     *
     * RESULT: Mechanic MUST be physically present with the user to proceed.
     *
     * COMPARISON: Swiggy uses the same OTP system for food delivery.
     * "Give this code to your delivery partner: 4728"
     */
    arrivalOtp: {
      type: String,
      // 4-digit code generated by server
      // Example: "7823"
      // NOT shown to mechanic — only sent to user's phone
    },

    arrivalOtpVerified: {
      type: Boolean,
      default: false,
      // Becomes true when mechanic correctly enters the OTP
    },

    arrivalOtpAt: {
      type: Date,
      // When the OTP was generated (for expiry check: OTP valid for 15 minutes)
    },

    // ── SECTION 7: FARE & PAYMENT ───────────────────────────────────────────────
    fare: FareSchema, // See FareSchema above for full explanation

    // Consumable Parts & Extra Materials (with Customer Digital Approval)
    consumableParts: [
      {
        name: { type: String, required: true },
        price: { type: Number, required: true },
        status: {
          type: String,
          enum: ['pending', 'approved', 'rejected'],
          default: 'pending',
        },
        requestedAt: { type: Date, default: Date.now },
        respondedAt: { type: Date },
      },
    ],

    // ── SECTION 8: ALL TIMESTAMPS ──────────────────────────────────────────────
    /**
     * We record WHEN each status change happened.
     * This data is used for:
     * - Analytics: "average time from request to acceptance = 2.3 minutes"
     * - Displaying: "Mechanic accepted 5 minutes ago"
     * - SLA monitoring: "No mechanic accepted in 4 minutes → expand search radius"
     * - Evidence: if there's a dispute about timing
     */
    requestedAt: {
      type: Date,
      default: Date.now,
      // When user submitted the request
    },

    assignedAt: { type: Date },    // Authoritative timestamp when dispatch was offered to mechanic
    assignedMechanics: [
      {
        mechanicId: { type: mongoose.Schema.Types.ObjectId, ref: 'Mechanic' },
        assignedAt: { type: Date, default: Date.now },
      },
    ],

    acceptedAt: { type: Date },    // When mechanic pressed "Accept"
    enRouteAt:  { type: Date },    // When mechanic confirmed "On My Way"
    arrivedAt:  { type: Date },    // When mechanic pressed "I've Arrived"
    inProgressAt: { type: Date },  // When OTP was verified and work started
    completedAt:  { type: Date },  // When mechanic pressed "Job Done"
    cancelledAt:  { type: Date },  // When cancellation happened

    // ── SECTION 9: CANCELLATION ─────────────────────────────────────────────────
    cancelledBy: {
      type: String,
      enum: ['user', 'mechanic', 'system'],
      // 'user'     — user cancelled (before or after acceptance)
      // 'mechanic' — mechanic cancelled after accepting (bad for their stats)
      // 'system'   — auto-cancelled (no mechanic found in 5 min, payment failed, etc.)
    },

    cancellationReason: {
      type: String,
      // Freetext reason for cancellation
      // Example: "Problem resolved on its own", "Found another mechanic"
    },

    cancellationFee: {
      type: Number,
      default: 0,
      // ₹ charged to user if they cancel AFTER mechanic was dispatched
      // Policy: 0 fee if cancelled within 2 min of acceptance
      //         ₹30 fee if cancelled after mechanic is already en route
    },

    // ── SECTION 10: RATINGS ────────────────────────────────────────────────────
    /**
     * Both parties rate each other after job completes.
     * User rates mechanic: 4 sub-scores (punctuality, quality, etc.)
     * Mechanic rates user: simple overall rating only
     *
     * These ratings go into:
     * 1. TrustScore collection (one entry per rating for full history)
     * 2. Mechanic.trustScore.overall (recalculated average)
     */
    userRating: RatingSchema,     // User rates the mechanic
    mechanicRating: RatingSchema, // Mechanic rates the user (simple)

    // ── SECTION 11: MECHANIC WORK NOTES ───────────────────────────────────────
    mechanicWorkNotes: {
      type: String,
      // What the mechanic did: "Found corroded battery terminal, cleaned + jumped"
      // Shown to user in their service history
    },

    workPhotos: {
      type: [String],
      default: [],
      // Photos taken by mechanic of completed work
      // Example: photo of fixed tire, photo of replaced battery
    },

    // ── SECTION 12: BROADCAST TRACKING ────────────────────────────────────────
    /**
     * WHAT IS BROADCASTING?
     * When a user submits a request, we don't assign one mechanic directly.
     * Instead, we BROADCAST to all eligible mechanics within radius.
     * The first one to press "Accept" gets the job.
     *
     * WHY TRACK WHO RECEIVED IT?
     * 1. Fairness: ensure all nearby mechanics got the notification
     * 2. Analytics: what % of mechanics accept vs ignore?
     * 3. Debugging: if a request never gets accepted, see who we sent it to
     */
    broadcastedTo: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'Mechanic',
      default: [],
      // Array of Mechanic IDs who received the push notification for this request
    },

    rejectedBy: [
      {
        mechanicId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Mechanic',
        },
        reason: {
          type: String,
          // Why they declined: "Too far", "Not my skill", "Busy"
        },
        rejectedAt: { type: Date, default: Date.now },
      },
    ],
    // Mechanics who explicitly pressed "Decline" on this request

    // ── SECTION 13: REAL-TIME TRACKING ────────────────────────────────────────
    socketRoomId: {
      type: String,
      // Unique room ID for Socket.IO real-time events for this request
      // Example: "request_64abc123xyz"
      // All events for this job (location updates, status changes) go to this room
    },

    // ── SECTION 14: ADMIN & AUDIT LOGS ─────────────────────────────────────────
    adminNotes: [
      {
        action: { type: String, required: true },
        performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        previousMechanicId: { type: mongoose.Schema.Types.ObjectId, ref: 'Mechanic' },
        newMechanicId: { type: mongoose.Schema.Types.ObjectId, ref: 'Mechanic' },
        reason: { type: String },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },

  { timestamps: true }
);

// ─────────────────────────────────────────────────────────────────────────────
// INDEXES
// ─────────────────────────────────────────────────────────────────────────────

// GeoJSON index on user's breakdown location (for finding nearby requests)
ServiceRequestSchema.index({ userLocation: '2dsphere' });

// Most common query: "show me all my requests" (user's history)
ServiceRequestSchema.index({ userId: 1 });

// "Show me all jobs assigned to me" (mechanic's job history)
ServiceRequestSchema.index({ mechanicId: 1 });

// "Show all pending requests near me" (mechanic's main screen)
ServiceRequestSchema.index({ status: 1 });

// Combined: pending requests in a city (for broadcast logic)
ServiceRequestSchema.index({ status: 1, requestedAt: -1 });
// -1 = descending (newest first)

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Creates "servicerequests" collection in MongoDB.
 * Other files use:
 *   const ServiceRequest = require('./models/ServiceRequest');
 */
module.exports = mongoose.model('ServiceRequest', ServiceRequestSchema);
