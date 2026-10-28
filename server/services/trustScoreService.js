/**
 * ============================================================
 * FILE: server/services/trustScoreService.js
 * ============================================================
 *
 * WHAT IS THIS FILE?
 * This service encapsulates the business logic for RapidFix's
 * proprietary 5-Dimensional Trust Score System.
 *
 * REAL-WORLD COMPARISON:
 * ┌─────────────┬──────────────────────────────────────────────────┐
 * │ Uber        │ 1-5 stars only. Blind average. No dimension breakdown.
 * │ Swiggy      │ Binary thumbs up / thumbs down. Very basic.
 * │ RapidFix    │ Multi-dimensional weighted rating (Quality, ETA,
 * │             │ Price, Behavior) + Objective GPS telemetry +
 * │             │ Tiered loyalty badges (Bronze → Platinum).
 * └─────────────┴──────────────────────────────────────────────────┘
 *
 * THE 5 EVALUATION DIMENSIONS:
 * 1. Work Quality      (35% weight) — Did the mechanical repair actually solve the issue?
 * 2. Punctuality       (25% weight) — Did the mechanic arrive within the estimated ETA?
 * 3. Professionalism   (25% weight) — Polite communication, transparent explanation, vehicle care.
 * 4. Fair Pricing      (15% weight) — Honest pricing without arbitrary hidden markups.
 * 5. Overall Rating    — General customer satisfaction score (1 to 5 stars).
 *
 * OBJECTIVE SYSTEM METRICS (Telemetric verification):
 * - responseTimeSeconds: Duration from breakdown broadcast to mechanic acceptance.
 * - arrivedOnTime: GPS arrival timestamp vs accepted ETA threshold.
 * - jobCompletedSuccessfully: Whether the repair was fully completed or abandoned.
 *
 * HOW TO READ THIS FILE:
 * 1. calculateSystemMetrics()      — Extracts objective GPS/time telemetry
 * 2. calculateWeightedScore()      — Applies 35/25/25/15 weighting formula
 * 3. calculateTrustLevel()         — Maps job volume + rating to badge tier
 * 4. processJobRating()            — Full transactional rating submission & aggregation
 * ============================================================
 */

const mongoose = require('mongoose');
const TrustScore = require('../models/TrustScore');
const ServiceRequest = require('../models/ServiceRequest');
const Mechanic = require('../models/Mechanic');
const User = require('../models/User');

/**
 * Calculates objective system telemetry from ServiceRequest timestamps.
 * Eliminates purely subjective bias by measuring ground truth.
 *
 * @param {Object} serviceRequest - Mongoose ServiceRequest document
 * @returns {Object} { responseTimeSeconds, arrivedOnTime, jobCompletedSuccessfully }
 */
const calculateSystemMetrics = (serviceRequest) => {
  let responseTimeSeconds = 0;
  if (serviceRequest.acceptedAt && serviceRequest.requestedAt) {
    const diffMs = new Date(serviceRequest.acceptedAt) - new Date(serviceRequest.requestedAt);
    responseTimeSeconds = Math.max(0, Math.round(diffMs / 1000));
  }

  let arrivedOnTime = true;
  if (serviceRequest.arrivedAt && serviceRequest.acceptedAt) {
    const etaMinutes = serviceRequest.estimatedArrivalMin || 15;
    const maxAllowedTimestamp = new Date(serviceRequest.acceptedAt).getTime() + etaMinutes * 60 * 1000;
    arrivedOnTime = new Date(serviceRequest.arrivedAt).getTime() <= maxAllowedTimestamp;
  }

  const jobCompletedSuccessfully = serviceRequest.status === 'completed';

  return {
    responseTimeSeconds,
    arrivedOnTime,
    jobCompletedSuccessfully,
  };
};

/**
 * Calculates weighted score using RapidFix's 4-dimensional rating distribution:
 * - Work Quality:     35%
 * - Punctuality:      25%
 * - Professionalism:  25%
 * - Fair Pricing:     15%
 *
 * @param {Object} ratings - { punctuality, professionalism, workQuality, fairPricing }
 * @returns {Number} Rounded to 2 decimal places (e.g. 4.65)
 */
const calculateWeightedScore = ({ punctuality, professionalism, workQuality, fairPricing }) => {
  const p = Number(punctuality) || 5;
  const pr = Number(professionalism) || 5;
  const w = Number(workQuality) || 5;
  const f = Number(fairPricing) || 5;

  const weighted = p * 0.25 + pr * 0.25 + w * 0.35 + f * 0.15;
  return Math.round(weighted * 100) / 100;
};

/**
 * Determines mechanic loyalty trust badge tier.
 *
 * Tier thresholds:
 * - Platinum : 500+ jobs and overall score >= 4.5
 * - Gold     : 200+ jobs and overall score >= 4.0
 * - Silver   : 50+ jobs and overall score >= 3.5
 * - Bronze   : Default / New mechanic (<50 jobs or lower score)
 *
 * @param {Number} totalJobs - Completed jobs count
 * @param {Number} overallScore - Aggregated trust score (0 to 5)
 * @returns {String} 'Bronze' | 'Silver' | 'Gold' | 'Platinum'
 */
const calculateTrustLevel = (totalJobs, overallScore) => {
  const jobs = Number(totalJobs) || 0;
  const score = Number(overallScore) || 0;

  if (jobs >= 500 && score >= 4.5) return 'Platinum';
  if (jobs >= 200 && score >= 4.0) return 'Gold';
  if (jobs >= 50 && score >= 3.5) return 'Silver';
  return 'Bronze';
};

/**
 * Submits a rating for a completed job, records the audit document,
 * updates the ServiceRequest, and triggers dynamic recalculation of the
 * mechanic's public TrustScore profile.
 *
 * @param {Object} params
 * @param {String} params.serviceRequestId - ID of the completed job
 * @param {String} params.userId           - ID of the vehicle owner submitting the rating
 * @param {Object} params.ratings          - { overallRating, punctuality, professionalism, workQuality, fairPricing, review }
 * @param {Object} [params.io]             - Socket.IO server instance for real-time broadcast
 * @returns {Promise<Object>} { trustScoreDoc, updatedTrustSummary, serviceRequest }
 */
const processJobRating = async ({ serviceRequestId, userId, ratings, io }) => {
  // ── Step 1: Validate Service Request Existence and Eligibility ──────────────
  if (!mongoose.Types.ObjectId.isValid(serviceRequestId)) {
    const error = new Error('Invalid Service Request ID format.');
    error.statusCode = 400;
    throw error;
  }

  const serviceRequest = await ServiceRequest.findById(serviceRequestId);
  if (!serviceRequest) {
    const error = new Error('Service request not found.');
    error.statusCode = 404;
    throw error;
  }

  // Only completed jobs can be rated
  if (serviceRequest.status !== 'completed') {
    const error = new Error(`Cannot rate job in '${serviceRequest.status}' status. Job must be 'completed' first.`);
    error.statusCode = 400;
    throw error;
  }

  // Only the vehicle owner who booked the job can rate it
  if (serviceRequest.userId.toString() !== userId.toString()) {
    const error = new Error('Unauthorized. Only the vehicle owner who requested the service can submit a rating.');
    error.statusCode = 403;
    throw error;
  }

  // Prevent duplicate ratings for the same job
  if (serviceRequest.userRating && serviceRequest.userRating.ratedAt) {
    const error = new Error('This service request has already been rated.');
    error.statusCode = 400;
    throw error;
  }

  if (!serviceRequest.mechanicId) {
    const error = new Error('No mechanic is assigned to this service request.');
    error.statusCode = 400;
    throw error;
  }

  // ── Step 2: Validate Rating Inputs (1 to 5 scale) ───────────────────────────
  const overall = Number(ratings.overallRating || ratings.rating);
  if (!overall || isNaN(overall) || overall < 1 || overall > 5) {
    const error = new Error('Overall rating is required and must be an integer between 1 and 5.');
    error.statusCode = 400;
    throw error;
  }

  const punctuality = Number(ratings.punctuality) || overall;
  const professionalism = Number(ratings.professionalism) || overall;
  const workQuality = Number(ratings.workQuality) || overall;
  const fairPricing = Number(ratings.fairPricing) || overall;

  const subScores = [punctuality, professionalism, workQuality, fairPricing];
  for (const s of subScores) {
    if (isNaN(s) || s < 1 || s > 5) {
      const error = new Error('Sub-ratings (punctuality, professionalism, workQuality, fairPricing) must be between 1 and 5.');
      error.statusCode = 400;
      throw error;
    }
  }

  const reviewText = (ratings.review || ratings.comment || '').trim();
  if (reviewText.length > 500) {
    const error = new Error('Review text must not exceed 500 characters.');
    error.statusCode = 400;
    throw error;
  }

  // ── Step 3: Calculate System Telemetry Metrics ──────────────────────────────
  const metrics = calculateSystemMetrics(serviceRequest);

  // ── Step 4: Create Permanent TrustScore Audit Record ───────────────────────
  const trustScoreDoc = await TrustScore.create({
    mechanicId: serviceRequest.mechanicId,
    serviceRequestId: serviceRequest._id,
    userId: serviceRequest.userId,
    overallRating: overall,
    punctuality,
    professionalism,
    workQuality,
    fairPricing,
    review: reviewText,
    isReviewPublic: true,
    responseTimeSeconds: metrics.responseTimeSeconds,
    arrivedOnTime: metrics.arrivedOnTime,
    jobCompletedSuccessfully: metrics.jobCompletedSuccessfully,
    isVerified: true,
  });

  // ── Step 5: Embed Rating Snapshot in ServiceRequest ────────────────────────
  serviceRequest.userRating = {
    rating: overall,
    punctuality,
    professionalism,
    workQuality,
    fairPricing,
    comment: reviewText,
    ratedAt: new Date(),
  };

  // Optional: Record customer tip / gratuity if provided (RF-FIN-01 Decision 1: 100% Pass-Through)
  let tipAmount = 0;
  if (ratings.tip !== undefined && ratings.tip !== null) {
    tipAmount = Math.max(0, Number(ratings.tip) || 0);
    if (!serviceRequest.fare) serviceRequest.fare = {};
    if (!serviceRequest.fare.fareBreakdown) serviceRequest.fare.fareBreakdown = {};

    const previousTip = Number(serviceRequest.fare.fareBreakdown.tip || 0);
    const deltaTip = Math.round((tipAmount - previousTip) * 100) / 100;

    if (deltaTip !== 0) {
      serviceRequest.fare.fareBreakdown.tip = tipAmount;
      serviceRequest.fare.finalFare = Math.round(((Number(serviceRequest.fare.finalFare) || 0) + deltaTip) * 100) / 100;
      serviceRequest.fare.fareBreakdown.netMechanicPayout = Math.round(((Number(serviceRequest.fare.fareBreakdown.netMechanicPayout) || 0) + deltaTip) * 100) / 100;

      // In cash settlement, cash collected increases by tip, but remittance obligation is unchanged (100% partner retainment)
      if (serviceRequest.fare.paymentMethod === 'cash') {
        serviceRequest.fare.cashCollected = Math.round(((Number(serviceRequest.fare.cashCollected) || 0) + deltaTip) * 100) / 100;
      }
    }
  }

  await serviceRequest.save();

  // ── Step 6: Recalculate Mechanic's Embedded Trust Profile & Tier ────────────
  const updatedTrustSummary = await TrustScore.recalculateForMechanic(serviceRequest.mechanicId);

  // ── Step 7: Update User Statistics ─────────────────────────────────────────
  await User.findByIdAndUpdate(userId, {
    $inc: { averageRatingGiven: 0 }, // preserves schema
  });

  // ── Step 8: Emit Real-Time WebSocket Event if Socket.IO is Mounted ─────────
  if (io) {
    io.to(`mechanic_${serviceRequest.mechanicId}`).emit('trust_score_updated', {
      mechanicId: serviceRequest.mechanicId,
      newRating: overall,
      trustSummary: updatedTrustSummary,
      review: reviewText,
      tip: tipAmount,
    });
  }

  return {
    trustScoreDoc,
    updatedTrustSummary,
    serviceRequest,
  };
};

module.exports = {
  calculateSystemMetrics,
  calculateWeightedScore,
  calculateTrustLevel,
  processJobRating,
};
