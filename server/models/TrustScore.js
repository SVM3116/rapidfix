/**
 * ============================================================
 * FILE: server/models/TrustScore.js
 * ============================================================
 *
 * WHAT IS THIS FILE?
 * This defines the schema for TrustScore — RapidFix's unique
 * differentiator from apps like Uber and Swiggy.
 *
 * COMPARISON WITH COMPETITORS:
 * ┌─────────────┬──────────────────────────────────────────────────┐
 * │ Uber        │ Simple 1–5 star after each trip. Just an average. │
 * │ Swiggy      │ Thumbs up/down per delivery. Very basic.          │
 * │ RapidFix    │ Multi-dimensional rating + behavioral tracking.   │
 * │             │ Full audit trail. Weighted trust levels.          │
 * └─────────────┴──────────────────────────────────────────────────┘
 *
 * HOW RAPIDFIX'S TRUST SYSTEM WORKS:
 *
 * 1. USER RATES MECHANIC after each job (5 dimensions):
 *    - Overall star rating (1–5)
 *    - Punctuality:      Did they arrive on time?
 *    - Professionalism:  Were they polite and clear?
 *    - Work Quality:     Was the vehicle actually fixed?
 *    - Fair Pricing:     Was the charge reasonable?
 *
 * 2. SYSTEM ALSO TRACKS (not user-rated):
 *    - Response time: How fast did they accept the request?
 *    - Completion:    Did they finish the job or abandon it?
 *    - On time:       Did they arrive within the ETA?
 *
 * 3. THE TRUST LEVEL BADGE (like loyalty tiers):
 *    Bronze   → New mechanic (0–50 jobs)
 *    Silver   → 51–200 jobs + rating ≥ 3.5
 *    Gold     → 201–500 jobs + rating ≥ 4.0
 *    Platinum → 500+ jobs + rating ≥ 4.5
 *
 * WHY A SEPARATE COLLECTION?
 *
 * The Mechanic model has a trustScore SUMMARY embedded in it:
 *   mechanic.trustScore.overall = 4.3
 *   mechanic.trustScore.totalRatings = 87
 *
 * But we ALSO need the FULL HISTORY of every rating event.
 * Reasons:
 * 1. Recalculation: if a fraudulent rating is removed, recalculate from raw data
 * 2. Transparency: mechanic can see exactly which job got them a 2-star
 * 3. Analytics: "average punctuality score in Bangalore = 3.8"
 * 4. Disputes: user claims they gave 5 stars, we have a record to check
 *
 * RELATIONSHIP:
 * TrustScore collection = raw exam papers (every answer sheet)
 * Mechanic.trustScore   = final marksheet (calculated from papers)
 *
 * HOW TO READ THIS FILE:
 * 1. TrustScoreSchema — the main schema
 * 2. Static methods — functions to recalculate the mechanic's summary
 * 3. Indexes and Export
 * ============================================================
 */

const mongoose = require('mongoose');

// ─────────────────────────────────────────────────────────────────────────────
// MAIN SCHEMA: TrustScore
// ─────────────────────────────────────────────────────────────────────────────
const TrustScoreSchema = new mongoose.Schema(
  {
    // ── SECTION 1: REFERENCES ────────────────────────────────────────────────
    /**
     * Every trust score entry links 3 things together:
     * - WHO was rated (the mechanic)
     * - FOR WHICH JOB (the service request)
     * - BY WHOM (the user)
     *
     * This triplet ensures we can:
     * - Find all ratings for a mechanic: filter by mechanicId
     * - Find ratings from a specific user: filter by userId
     * - Prevent duplicate ratings: one serviceRequestId = one TrustScore entry
     */

    mechanicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Mechanic',
      required: true,
      // The mechanic who is being rated
      // This is the FOREIGN KEY linking to the Mechanic collection
    },

    serviceRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ServiceRequest',
      required: true,
      unique: true,
      // One ServiceRequest = maximum ONE TrustScore entry
      // unique: true prevents a user from rating the same job twice
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      // The user who gave this rating
      // Needed to: show mechanic "Manoj gave you 5 stars", flag fake ratings
    },

    // ── SECTION 2: USER RATINGS (given by the user) ──────────────────────────
    /**
     * These are the stars/scores submitted by the user after job completion.
     * All are on a scale of 1 to 5.
     */

    overallRating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      // The main star rating — "4 out of 5 stars"
      // This is the number shown publicly on mechanic's profile
    },

    punctuality: {
      type: Number,
      min: 1,
      max: 5,
      // Did mechanic arrive within the estimated time?
      // Example: ETA was 12 minutes, they arrived in 10 → user rates 5/5
      //          ETA was 12 minutes, they arrived in 35 → user rates 1/5
    },

    professionalism: {
      type: Number,
      min: 1,
      max: 5,
      // Was the mechanic polite, communicative, and respectful?
      // Did they explain what was wrong and what they did?
      // Did they respect the user's vehicle (not scratch it)?
    },

    workQuality: {
      type: Number,
      min: 1,
      max: 5,
      // Was the actual problem FIXED properly?
      // A puncture repair that holds → 5/5
      // A battery jumpstart that died again in 10 minutes → 1/5
      // This is the MOST IMPORTANT sub-score for the mechanic's reputation
    },

    fairPricing: {
      type: Number,
      min: 1,
      max: 5,
      // Did the final fare feel reasonable for the work done?
      // Was the price disclosed clearly before work started?
      // Were there hidden charges?
    },

    review: {
      type: String,
      maxlength: 500,
      trim: true,
      // Optional written review — qualitative feedback
      // Example: "Rajesh arrived super fast and fixed my flat tire perfectly.
      //           Very professional. Will definitely call again!"
    },

    isReviewPublic: {
      type: Boolean,
      default: true,
      // true  = show this review on mechanic's public profile
      // false = admin hidden it (abusive language, privacy request, etc.)
    },

    // ── SECTION 3: SYSTEM-CALCULATED METRICS ─────────────────────────────────
    /**
     * These are NOT given by the user — they are automatically
     * calculated by the server based on timestamps from ServiceRequest.
     *
     * WHY SYSTEM METRICS?
     * User ratings are subjective: "2 stars because I was in a bad mood"
     * System metrics are OBJECTIVE: "Mechanic arrived 18 minutes late — fact"
     *
     * We combine both to get a fair, balanced trust score.
     */

    responseTimeSeconds: {
      type: Number,
      // Time in seconds from request sent to mechanic's acceptance
      // Calculated as: serviceRequest.acceptedAt - serviceRequest.requestedAt
      // Example: 45 seconds = very fast (good)
      //          8 minutes = slow (bad for ranking)
      // A mechanic who responds fast ranks higher in search results
    },

    arrivedOnTime: {
      type: Boolean,
      // Did mechanic arrive by the estimated time?
      // Calculated as: serviceRequest.arrivedAt <= estimatedArrivalTime
      // estimatedArrivalTime = acceptedAt + estimatedArrivalMin (in minutes)
    },

    jobCompletedSuccessfully: {
      type: Boolean,
      default: true,
      // Was the job completed without being cancelled mid-way?
      // false if mechanic abandoned the job after starting
    },

    // ── SECTION 4: MECHANIC'S RESPONSE TO RATING ─────────────────────────────
    mechanicResponse: {
      type: String,
      maxlength: 300,
      // Mechanic can reply to a review (like Google Maps review response)
      // Example: "Thank you for the review! Sorry for the delay — traffic was bad."
    },

    mechanicRespondedAt: {
      type: Date,
      // When mechanic wrote their response
    },

    // ── SECTION 5: ADMIN FLAGS ────────────────────────────────────────────────
    isFlagged: {
      type: Boolean,
      default: false,
      // Admin can flag suspicious ratings for review
      // Example: 50 ratings submitted in 1 hour from different accounts = fraud
    },

    flagReason: {
      type: String,
      // Why it was flagged: "Possible fake review", "Abusive content"
    },

    isVerified: {
      type: Boolean,
      default: true,
      // After admin reviews a flagged rating, they set this
      // false = excluded from trust score calculation
    },
  },

  { timestamps: true }
  // createdAt = when user submitted the rating (right after job completion)
  // updatedAt = last modified (if mechanic responded or admin action)
);

// ─────────────────────────────────────────────────────────────────────────────
// INDEXES
// ─────────────────────────────────────────────────────────────────────────────

// Most common query: "get all ratings for mechanic X" (sorted newest first)
TrustScoreSchema.index({ mechanicId: 1, createdAt: -1 });

// Prevent duplicate: one rating per service request (also enforced by unique above)
TrustScoreSchema.index({ serviceRequestId: 1 }, { unique: true });

// Admin view: show all flagged ratings for review
TrustScoreSchema.index({ isFlagged: 1 });

// ─────────────────────────────────────────────────────────────────────────────
// STATIC METHOD: Recalculate Mechanic's Trust Score Summary
// ─────────────────────────────────────────────────────────────────────────────
/**
 * WHAT IS A STATIC METHOD?
 * A static method belongs to the MODEL (TrustScore), not to a single document.
 * You call it like: TrustScore.recalculateForMechanic(mechanicId)
 *
 * WHY RECALCULATE?
 * Every time a new rating is submitted, or a rating is removed (fraud),
 * we call this method to update the mechanic's embedded trustScore summary.
 *
 * HOW IT WORKS:
 * 1. Fetch ALL verified ratings for this mechanic from TrustScore collection
 * 2. Calculate averages for each dimension
 * 3. Determine trust level based on job count + overall rating
 * 4. Update mechanic.trustScore with new values
 *
 * This is called from the "submit rating" API endpoint (Day 10).
 */
TrustScoreSchema.statics.recalculateForMechanic = async function (mechanicId) {
  const Mechanic = mongoose.model('Mechanic');

  // Step 1: Aggregate all verified ratings for this mechanic
  const stats = await this.aggregate([
    {
      $match: {
        mechanicId: new mongoose.Types.ObjectId(mechanicId),
        isVerified: true, // Only count verified (non-fraudulent) ratings
      },
    },
    {
      $group: {
        _id: null, // Group ALL documents together (we want one result)

        // Count total ratings
        totalRatings: { $sum: 1 },

        // Calculate averages for each dimension
        // $avg = MongoDB's built-in average function
        avgOverall:        { $avg: '$overallRating'   },
        avgPunctuality:    { $avg: '$punctuality'     },
        avgProfessionalism:{ $avg: '$professionalism' },
        avgWorkQuality:    { $avg: '$workQuality'     },
        avgFairPricing:    { $avg: '$fairPricing'     },

        // Calculate arrival on-time rate
        // Convert boolean to number (true=1, false=0), then average = percentage
        onTimeCount: {
          $sum: { $cond: ['$arrivedOnTime', 1, 0] },
          // $cond: if arrivedOnTime is true, add 1, else add 0
        },

        // Calculate completion rate
        completionCount: {
          $sum: { $cond: ['$jobCompletedSuccessfully', 1, 0] },
        },
      },
    },
  ]);

  // If no ratings exist yet (new mechanic), use default values
  if (stats.length === 0) {
    await Mechanic.findByIdAndUpdate(mechanicId, {
      'trustScore.overall':         0,
      'trustScore.totalRatings':    0,
      'trustScore.onTimeRate':      100,
      'trustScore.completionRate':  100,
      'trustScore.trustLevel':      'Bronze',
      'trustScore.lastUpdated':     new Date(),
    });
    return;
  }

  const data = stats[0];
  const total = data.totalRatings;

  // Step 2: Calculate weighted overall score
  // We weight work quality higher because it's the most important metric
  // Weights: punctuality 25% + professionalism 25% + workQuality 35% + fairPricing 15%
  const weightedScore = (
    (data.avgPunctuality     || 0) * 0.25 +
    (data.avgProfessionalism || 0) * 0.25 +
    (data.avgWorkQuality     || 0) * 0.35 +
    (data.avgFairPricing     || 0) * 0.15
  );

  // Round to 2 decimal places: 4.367 → 4.37
  const overall = Math.round(weightedScore * 100) / 100;

  // Calculate rates as percentages
  const onTimeRate     = Math.round((data.onTimeCount     / total) * 100);
  const completionRate = Math.round((data.completionCount / total) * 100);

  // Step 3: Determine trust level (uses mechanic's total jobs + rating)
  // We need total jobs from the Mechanic document
  const mechanic = await Mechanic.findById(mechanicId).select('totalJobsDone');
  const jobs = mechanic?.totalJobsDone || 0;

  let trustLevel = 'Bronze';
  if      (jobs >= 500 && overall >= 4.5) trustLevel = 'Platinum';
  else if (jobs >= 200 && overall >= 4.0) trustLevel = 'Gold';
  else if (jobs >= 50  && overall >= 3.5) trustLevel = 'Silver';
  // else remains 'Bronze'

  // Step 4: Update the mechanic's embedded trust score summary
  // 'trustScore.overall' — this dot notation updates a nested field
  await Mechanic.findByIdAndUpdate(mechanicId, {
    'trustScore.overall':        overall,
    'trustScore.totalRatings':   total,
    'trustScore.onTimeRate':     onTimeRate,
    'trustScore.completionRate': completionRate,
    'trustScore.trustLevel':     trustLevel,
    'trustScore.lastUpdated':    new Date(),
  });

  // Return the calculated values (useful for API response)
  return { overall, totalRatings: total, onTimeRate, completionRate, trustLevel };
};

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Creates "trustscores" collection in MongoDB.
 * Other files use:
 *   const TrustScore = require('./models/TrustScore');
 *
 * Usage after a job completes:
 *   await TrustScore.create({ mechanicId, serviceRequestId, userId, overallRating: 5, ... });
 *   await TrustScore.recalculateForMechanic(mechanicId);
 *   // This updates mechanic.trustScore summary automatically
 */
module.exports = mongoose.model('TrustScore', TrustScoreSchema);
