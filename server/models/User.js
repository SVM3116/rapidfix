/**
 * ============================================================
 * FILE: server/models/User.js
 * ============================================================
 *
 * WHAT IS THIS FILE?
 * This file defines the "shape" (schema) of a User document
 * stored in MongoDB. Think of it like a form template —
 * every user who signs up will have these exact fields.
 *
 * WHO IS A "USER" IN RAPIDFIX?
 * A User is the person whose vehicle broke down and needs help.
 * (Like a "Rider" in Uber or a "Customer" in Swiggy)
 *
 * HOW TO READ THIS FILE:
 * 1. Start from the top — we import Mongoose (the MongoDB library)
 * 2. We define sub-schemas (vehicle shape, location shape)
 * 3. We define the main UserSchema with all fields
 * 4. At the bottom, we export the model so other files can use it
 *
 * HOW DATA IS SAVED:
 * When a new user signs up:
 *   const user = new User({ name: "Manoj", phone: "+917975464020" });
 *   await user.save(); // saves to MongoDB
 * ============================================================
 */

const mongoose = require('mongoose'); // Mongoose is the library that talks to MongoDB
const bcrypt   = require('bcryptjs'); // Password hashing engine for admin security portal

// ─────────────────────────────────────────────────────────────────────────────
// SUB-SCHEMA 1: Vehicle
// ─────────────────────────────────────────────────────────────────────────────
/**
 * WHY A SEPARATE VEHICLE SCHEMA?
 * A user may own multiple vehicles (a car AND a bike).
 * So we store vehicles as an ARRAY inside the user document.
 * Each item in that array follows this VehicleSchema shape.
 *
 * REAL WORLD COMPARISON:
 * Uber only tracks WHERE you are — they don't need your vehicle details.
 * RapidFix NEEDS vehicle info because the mechanic must know
 * what tools/parts to bring BEFORE arriving at your location.
 */
const VehicleSchema = new mongoose.Schema({
  make: {
    type: String,      // The brand of the vehicle
    required: true,    // Must be provided
    trim: true,        // Remove extra spaces
    // Example: "Maruti", "Honda", "Hyundai", "Royal Enfield"
  },

  model: {
    type: String,      // The specific model name
    required: true,
    trim: true,
    // Example: "Swift", "Activa", "Creta", "Thunderbird"
  },

  year: {
    type: Number,      // Manufacturing year
    required: true,
    min: 1980,         // No vehicles older than 1980
    max: new Date().getFullYear() + 1, // Can't be from the future
    // Example: 2019, 2021, 2023
  },

  color: {
    type: String,
    trim: true,
    // Example: "Red", "White", "Midnight Blue"
    // Helps mechanic identify the correct vehicle at the breakdown spot
  },

  registrationNo: {
    type: String,
    required: true,
    uppercase: true,   // Always store in uppercase: "KA-01-MF-1234"
    trim: true,
    // This is the vehicle's number plate
    // CRITICAL: mechanic uses this to confirm they found the right vehicle
  },

  fuelType: {
    type: String,
    enum: ['petrol', 'diesel', 'electric', 'cng', 'hybrid'],
    // 'enum' means: only these exact values are allowed
    // Important for: fuel delivery requests (wrong fuel can damage engine)
    default: 'petrol',
  },

  category: {
    type: String,
    enum: ['car', 'suv', 'bike', 'scooter', 'other'],
    default: 'car',
    lowercase: true,
    trim: true,
  },

  isDefault: {
    type: Boolean,
    default: false,
    // If user has 2 vehicles, one is marked as "default"
    // The app pre-fills this vehicle when making a new service request
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// SUB-SCHEMA 2: Saved Location
// ─────────────────────────────────────────────────────────────────────────────
/**
 * WHY SAVED LOCATIONS?
 * Like Uber's "Home" and "Work" saved places.
 * Users can save frequently visited locations so they don't
 * have to type the address every time they need help.
 *
 * GEOJSON FORMAT:
 * MongoDB uses a special format called GeoJSON to store map coordinates.
 * Format: { type: "Point", coordinates: [longitude, latitude] }
 * NOTE: It's [LONGITUDE, LATITUDE] — longitude FIRST. This is opposite to
 * Google Maps which uses (lat, lng). Don't get confused!
 */
const SavedLocationSchema = new mongoose.Schema({
  label: {
    type: String,
    trim: true,
    // Example: "Home", "Office", "College", "Gym"
  },

  address: {
    type: String,
    // Full text address for display
    // Example: "123, 5th Cross, Koramangala, Bangalore - 560034"
  },

  landmark: {
    type: String,
    trim: true,
    // Highway milestone, toll plaza, cross road, or nearest landmark
    // Example: "Opposite HP Petrol Bunk, NH 44 Mile 12"
  },

  coordinates: {
    type: {
      type: String,
      enum: ['Point'],   // GeoJSON requires the type to be exactly "Point"
      default: 'Point',
    },
    coordinates: {
      type: [Number],    // Array of two numbers: [longitude, latitude]
      // Example: [77.6245, 12.9352] — this is Koramangala, Bangalore
    },
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// SUB-SCHEMA 3: Personal Emergency Contact (Sprint 5 — Day 41+)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * PERSONAL EMERGENCY CONTACT SUB-SCHEMA
 * Stores up to TWO personal trusted contacts (family member, spouse, friend)
 * per customer. In an emergency, RapidFix prepares a pre-filled distress SMS
 * to the designated Primary contact containing available GPS coordinates.
 */
const PersonalEmergencyContactSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Contact full name is required'],
      trim: true,
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },
    relationship: {
      type: String,
      required: [true, 'Relationship is required'],
      enum: ['spouse', 'parent', 'sibling', 'child', 'friend', 'relative', 'other'],
      default: 'relative',
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: [true, '10-digit mobile number is required'],
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Please enter a valid 10-digit Indian mobile number'],
    },
    countryCode: {
      type: String,
      default: '+91',
      trim: true,
    },
    isPrimary: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// ─────────────────────────────────────────────────────────────────────────────
// MAIN SCHEMA: User
// ─────────────────────────────────────────────────────────────────────────────
/**
 * This is the MAIN schema. It uses the sub-schemas defined above.
 * Think of this as the complete "form" that every user fills.
 */
const UserSchema = new mongoose.Schema(
  {
    // ── SECTION 1: IDENTITY ──────────────────────────────────────────────────
    /**
     * Basic information about who the user is.
     */

    name: {
      type: String,
      // NOT required at registration — user only has phone number at OTP login.
      // Name is collected during onboarding (profile completion screen).
      // required: false (default) — user fills this in later.
      default: '',
      trim: true,
      maxlength: [50, 'Name cannot exceed 50 characters'],
      // Example: "Manoj Kumar V."
    },

    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      unique: true,     // No two users can have the same phone number
      trim: true,
      // Format: "+917975464020" (with country code)
      // This is the PRIMARY login method — Firebase OTP is sent to this number
      // Like Uber: you log in with your phone number, not email+password
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,  // Always store as lowercase
      // Email is OPTIONAL in RapidFix (phone is enough to login)
      // Used for: sending receipts, support emails
    },

    profilePhoto: {
      type: String,
      // Stores the URL (web address) of the uploaded photo
      // Example: "/uploads/users/profile_64abc123.jpg"
      // The actual file is stored on the server using Multer (Day 4 setup)
    },

    firebaseUID: {
      type: String,
      unique: true,     // Each Firebase user has one unique ID
      sparse: true,     // 'sparse' allows multiple null values (some users may not have it yet)
      // Firebase gives every authenticated user a unique string ID
      // Example: "abc123XYZdef456"
      // We use this to verify: "is this person who they say they are?"
    },

    role: {
      type: String,
      enum: ['user', 'mechanic', 'admin'],
      default: 'user',
      // 'user'     = person who needs help (customer)
      // 'mechanic' = person who provides help (service provider)
      // 'admin'    = RapidFix team member who manages the app
      // Why on User model? Because User and Mechanic share the same collection.
      // We differentiate them by this 'role' field.
    },

    password: {
      type: String,
      select: false, // Hidden by default from JSON outputs for enterprise security
    },

    // ── SECTION 2: VEHICLES ──────────────────────────────────────────────────
    /**
     * A user can register multiple vehicles.
     * vehicles: [] means it's an array of VehicleSchema objects.
     *
     * EXAMPLE in MongoDB:
     * vehicles: [
     *   { make: "Maruti", model: "Swift", color: "Red", isDefault: true },
     *   { make: "Honda", model: "Activa", color: "Black", isDefault: false }
     * ]
     */
    vehicles: [VehicleSchema], // Array of vehicles, each following VehicleSchema

    // ── SECTION 3: SAVED LOCATIONS ────────────────────────────────────────────
    /**
     * Like Uber's "Home" and "Work" saved places.
     * When user requests help, they can pick a saved location
     * instead of typing the address every time.
     */
    savedLocations: [SavedLocationSchema], // Array of saved places

    // ── SECTION 3.5: PERSONAL EMERGENCY CONTACTS (MAX 2) ─────────────────────
    /**
     * Stored personal emergency contacts for roadside distress notification.
     * Hard-capped at 2 contacts per customer account.
     */
    personalEmergencyContacts: {
      type: [PersonalEmergencyContactSchema],
      validate: [
        (val) => !val || val.length <= 2,
        'A maximum of 2 personal emergency contacts can be registered',
      ],
      default: [],
    },

    /**
     * Customer preference flag: true if customer tapped 'Skip for now'
     * on the post-login emergency contact onboarding prompt.
     * Persisted on the database so the user is never repeatedly interrupted.
     */
    hasSkippedEmergencyOnboarding: {
      type: Boolean,
      default: false,
    },

    // ── SECTION 4: ACCOUNT STATUS ─────────────────────────────────────────────
    /**
     * Flags that control whether the user can access the app.
     */

    isActive: {
      type: Boolean,
      default: true,
      // false = account is banned or deactivated
      // Admin can set this to false to block a user
    },

    isBlocked: {
      type: Boolean,
      default: false,
      // true = account has been suspended by platform administration
    },

    isPhoneVerified: {
      type: Boolean,
      default: false,
      // Becomes true after user successfully verifies OTP
      // Unverified users can browse but cannot request service
    },

    lastLoginAt: {
      type: Date,
      // Automatically updated every time user opens the app
      // Useful for: "show recently active users", security monitoring
    },

    // ── SECTION 5: USAGE STATS ────────────────────────────────────────────────
    /**
     * Denormalized stats — stored directly on the user document
     * instead of counting from the ServiceRequest collection every time.
     *
     * DENORMALIZATION means storing a calculated value (like a count)
     * directly on the document so you don't have to run a heavy
     * database query every time you need it.
     * Trade-off: must update this when a new request is created.
     */

    totalRequests: {
      type: Number,
      default: 0,
      // How many times this user has called for help
      // Incremented by 1 every time a ServiceRequest is created
    },

    cancelCount: {
      type: Number,
      default: 0,
      // How many times this user cancelled after a mechanic accepted
      // HIGH cancel count = unreliable user → mechanics may avoid
    },

    averageRatingGiven: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
      // Average rating this user gives to mechanics
      // Recalculated whenever user submits a new rating
    },

    walletBalance: {
      type: Number,
      default: 0,
      min: [0, 'Wallet balance cannot be negative'],
      // Stored user in-app wallet balance for emergency cashless service payments
    },
  },

  // ── SCHEMA OPTIONS ──────────────────────────────────────────────────────────
  {
    timestamps: true,
    /**
     * timestamps: true automatically adds two fields to EVERY document:
     *   createdAt — date/time when the document was first created
     *   updatedAt — date/time when the document was last modified
     *
     * You don't need to manage these manually. MongoDB handles them.
     * Example: createdAt: "2026-08-13T10:30:00.000Z"
     */
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// INDEXES
// ─────────────────────────────────────────────────────────────────────────────
/**
 * NOTE: phone and firebaseUID already have implicit indexes because
 * they are declared with 'unique: true' in the schema above.
 * 'unique: true' automatically creates a unique index in MongoDB.
 * We do NOT call UserSchema.index() for them again — that causes
 * Mongoose to warn about duplicate index definitions.
 *
 * Additional indexes for fields NOT marked unique:
 * (none needed for User — phone and firebaseUID cover all query patterns)
 */

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT
// ─────────────────────────────────────────────────────────────────────────────
/**
 * mongoose.model('User', UserSchema) creates the actual Model.
 *
 * The first argument 'User' becomes the MongoDB collection name.
 * Mongoose automatically makes it lowercase + plural: "users"
 * So this creates a "users" collection in your MongoDB Atlas database.
 *
 * HOW OTHER FILES USE THIS:
 *   const User = require('./models/User');
 *   const newUser = new User({ name: "Arihant", phone: "+91..." });
 *   await newUser.save();
 */
/**
 * Method to verify password for administrator authentication
 */
UserSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password) return false;
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);
