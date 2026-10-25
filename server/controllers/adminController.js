/**
 * ============================================================
 * FILE: server/controllers/adminController.js
 * ============================================================
 *
 * WHAT IS THIS FILE?
 * This is the ADMIN CONTROLLER — it contains all the business
 * logic for RapidFix administrative operations and platform oversight.
 *
 * WHY IS THIS SEPARATE FROM OTHER CONTROLLERS?
 * ┌──────────────────────┬───────────────────────────────────────────┐
 * │ authController       │ User & Mechanic login / OTP verification  │
 * │ mechanicController   │ Mechanic profile, skills, GPS location    │
 * │ requestController    │ Roadside dispatch & status state machine  │
 * │ adminController      │ Platform oversight, verification gateway, │
 * │                      │ compliance enforcement & analytics        │
 * └──────────────────────┴───────────────────────────────────────────┘
 *
 * ROLES AND ACCESS CONTROL:
 * Every function in this controller MUST be invoked by an authenticated
 * user whose JWT role is strictly 'admin'.
 * Enforced at route level: protect -> authorize('admin').
 *
 * FUNCTIONS IN THIS FILE:
 * 1. getPendingMechanics   — GET   /api/admin/mechanics/pending
 * 2. verifyMechanic        — PATCH /api/admin/mechanics/:id/verify
 * 3. getPlatformAnalytics  — GET   /api/admin/analytics
 *
 * HOW TO READ THIS FILE:
 * 1. Imports and dependencies
 * 2. getPendingMechanics: Paginated list of unverified mechanics
 * 3. verifyMechanic: State transition (approved, rejected, suspended)
 * 4. getPlatformAnalytics: High-performance aggregated KPI pipeline
 * ============================================================
 */

const mongoose = require('mongoose');
const Mechanic = require('../models/Mechanic');
const User = require('../models/User');
const ServiceRequest = require('../models/ServiceRequest');
const TrustScore = require('../models/TrustScore');

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 1: getPendingMechanics
// ─────────────────────────────────────────────────────────────────────────────
/**
 * GET /api/admin/mechanics/pending
 *
 * WHEN IS THIS CALLED?
 * When an administrator opens the Admin Verification Dashboard to inspect
 * mechanics who have registered and uploaded their KYC/workshop documents,
 * but are awaiting official clearance before taking live jobs.
 *
 * PREREQUISITES:
 * - Caller must be authenticated with role 'admin'
 *
 * QUERY PARAMETERS (all optional):
 * - page   (Number, default: 1)
 * - limit  (Number, default: 10, max: 50)
 * - skill  (String, e.g., 'puncture_repair')
 * - search (String, search across name, phone, workshopName)
 *
 * RESPONSE:
 * {
 *   success: true,
 *   count: 2,
 *   total: 2,
 *   totalPages: 1,
 *   currentPage: 1,
 *   mechanics: [ { ... } ]
 * }
 */
const getPendingMechanics = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    // ── Step 1: Build filter query ──────────────────────────────────────────
    const filter = {
      verificationStatus: 'pending',
    };

    // Filter by specific mechanical skill if requested
    if (req.query.skill && req.query.skill.trim()) {
      filter.skills = req.query.skill.trim();
    }

    // Text search on name, phone, shopName, or workshopName
    if (req.query.search && req.query.search.trim()) {
      const searchRegex = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [
        { name: searchRegex },
        { phone: searchRegex },
        { shopName: searchRegex },
        { workshopName: searchRegex },
      ];
    }

    // ── Step 2: Query database with pagination and field projection ─────────
    const [mechanics, total] = await Promise.all([
      Mechanic.find(filter)
        .select(
          '_id name phone email shopName workshopName shopAddress address skills experienceYears ' +
          'aadharNumber drivingLicenceNo panNumber profilePhoto ' +
          'verificationStatus isVerified createdAt'
        )
        .sort({ createdAt: -1 }) // Newest registrations first
        .skip(skip)
        .limit(limit)
        .lean(),
      Mechanic.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    // ── Step 3: Return response ──────────────────────────────────────────────
    return res.status(200).json({
      success: true,
      count: mechanics.length,
      total,
      totalPages,
      currentPage: page,
      mechanics,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 2: verifyMechanic
// ─────────────────────────────────────────────────────────────────────────────
/**
 * PATCH /api/admin/mechanics/:id/verify
 *
 * WHEN IS THIS CALLED?
 * When an administrator approves, rejects, or suspends a mechanic's account.
 *
 * PREREQUISITES:
 * - Caller must be authenticated with role 'admin'
 * - :id must be a valid MongoDB ObjectId
 * - Body status must be 'approved', 'rejected', or 'suspended'
 *
 * REQUEST BODY:
 * {
 *   status: "approved" | "rejected" | "suspended",
 *   note: "All identity documents verified against government portal."
 * }
 *
 * STATE TRANSITION RULES:
 * - 'approved':
 *     verificationStatus = 'approved'
 *     isVerified = true
 *     verifiedBy = req.user.id
 *     verifiedAt = new Date()
 * - 'rejected':
 *     verificationStatus = 'rejected'
 *     isVerified = false
 *     isOnline = false (safety cutoff)
 *     verifiedBy = req.user.id
 *     verifiedAt = new Date()
 * - 'suspended':
 *     verificationStatus = 'suspended'
 *     isVerified = false
 *     isOnline = false (immediate force offline)
 *     verifiedBy = req.user.id
 *     verifiedAt = new Date()
 */
const verifyMechanic = async (req, res, next) => {
  try {
    const { id } = req.params;
    let { status, note, isApproved, rejectionReason } = req.body;
    const adminId = req.user.id || req.user._id;

    if (!status && typeof isApproved === 'boolean') {
      status = isApproved ? 'approved' : 'rejected';
    }
    if (!note && rejectionReason) {
      note = rejectionReason;
    }

    // ── Step 1: Validate mechanic ObjectId ──────────────────────────────────
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid mechanic ID format.',
      });
    }

    // ── Step 2: Validate target verification status ─────────────────────────
    const allowedStatuses = ['approved', 'rejected', 'suspended'];
    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status is required and must be one of: ${allowedStatuses.join(', ')}.`,
      });
    }

    // ── Step 3: Find mechanic document ──────────────────────────────────────
    const mechanic = await Mechanic.findById(id);
    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: `Mechanic with ID '${id}' was not found.`,
      });
    }

    // ── Step 4: Apply state transitions based on status ─────────────────────
    mechanic.verificationStatus = status;
    mechanic.verifiedBy = adminId;
    mechanic.verifiedAt = new Date();

    if (status === 'approved') {
      mechanic.isVerified = true;
    } else {
      // Rejection or suspension revokes verified badge and forces offline
      mechanic.isVerified = false;
      mechanic.isOnline = false;
      mechanic.isOnDuty = false;
    }

    await mechanic.save();

    // ── Step 5: Return confirmation response ────────────────────────────────
    return res.status(200).json({
      success: true,
      message: `Mechanic '${mechanic.name || mechanic.phone}' verification status successfully updated to '${status}'.`,
      mechanic: {
        _id: mechanic._id,
        name: mechanic.name,
        phone: mechanic.phone,
        workshopName: mechanic.workshopName,
        verificationStatus: mechanic.verificationStatus,
        isVerified: mechanic.isVerified,
        isOnline: mechanic.isOnline,
        verifiedBy: mechanic.verifiedBy,
        verifiedAt: mechanic.verifiedAt,
        note: note || undefined,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLER 3: getPlatformAnalytics
// ─────────────────────────────────────────────────────────────────────────────
/**
 * GET /api/admin/analytics
 *
 * WHEN IS THIS CALLED?
 * When an administrator accesses the Command Center / Executive Dashboard
 * to view real-time platform metrics, revenue, job volume, and quality ratings.
 *
 * PREREQUISITES:
 * - Caller must be authenticated with role 'admin'
 *
 * METRICS COMPUTED:
 * 1. User metrics: Total users, active vs blocked
 * 2. Mechanic metrics: Total mechanics, approved, pending, rejected, online, on-duty
 * 3. Request metrics: Total requests, completed, cancelled, active in-progress
 * 4. Financial metrics: Gross Merchandise Value (GMV), labor fees, platform convenience fees
 * 5. Quality Index: Average customer rating, dimension averages, GPS on-time arrival rate
 */
const getPlatformAnalytics = async (req, res, next) => {
  try {
    // ── Run parallel database counts and aggregations for top performance ───
    const [
      totalUsers,
      blockedUsers,
      totalMechanics,
      approvedMechanics,
      pendingMechanics,
      rejectedMechanics,
      suspendedMechanics,
      onlineMechanics,
      onDutyMechanics,
      totalRequests,
      completedRequests,
      cancelledRequests,
      activeRequests,
      revenueAggregation,
      trustAggregation,
    ] = await Promise.all([
      // User counts: total and blocked/inactive accounts
      User.countDocuments({ role: 'user' }),
      User.countDocuments({ role: 'user', $or: [{ isActive: false }, { isBlocked: true }] }),

      // Mechanic counts by verification status & availability
      Mechanic.countDocuments(),
      Mechanic.countDocuments({ verificationStatus: 'approved' }),
      Mechanic.countDocuments({ verificationStatus: 'pending' }),
      Mechanic.countDocuments({ verificationStatus: 'rejected' }),
      Mechanic.countDocuments({ verificationStatus: 'suspended' }),
      Mechanic.countDocuments({ isOnline: true }),
      Mechanic.countDocuments({ isOnDuty: true }),

      // Service Request counts
      ServiceRequest.countDocuments(),
      ServiceRequest.countDocuments({ status: 'completed' }),
      ServiceRequest.countDocuments({ status: 'cancelled' }),
      ServiceRequest.countDocuments({
        status: { $in: ['pending', 'accepted', 'en_route', 'arrived', 'in_progress'] },
      }),

      // Financial aggregation on completed service requests
      ServiceRequest.aggregate([
        { $match: { status: 'completed' } },
        {
          $group: {
            _id: null,
            totalGMV: { $sum: '$fare.finalFare' },
            totalLaborCharges: { $sum: '$fare.fareBreakdown.laborCharge' },
            totalPartsCharges: { $sum: '$fare.fareBreakdown.partsCharge' },
            totalPlatformFees: { $sum: '$fare.fareBreakdown.convenienceFee' },
            avgJobFare: { $avg: '$fare.finalFare' },
          },
        },
      ]),

      // Trust score & quality aggregation across verified ratings
      TrustScore.aggregate([
        { $match: { isVerified: true } },
        {
          $group: {
            _id: null,
            totalRatingsCount: { $sum: 1 },
            avgOverall: { $avg: '$overallRating' },
            avgPunctuality: { $avg: '$punctuality' },
            avgProfessionalism: { $avg: '$professionalism' },
            avgWorkQuality: { $avg: '$workQuality' },
            avgFairPricing: { $avg: '$fairPricing' },
            onTimePercentage: {
              $avg: { $cond: ['$arrivedOnTime', 100, 0] },
            },
          },
        },
      ]),
    ]);

    // ── Step 2: Format financial metrics ────────────────────────────────────
    const rev = revenueAggregation[0] || {};
    const financials = {
      totalGMV: Math.round((rev.totalGMV || 0) * 100) / 100,
      totalLaborCharges: Math.round((rev.totalLaborCharges || 0) * 100) / 100,
      totalPartsCharges: Math.round((rev.totalPartsCharges || 0) * 100) / 100,
      totalPlatformFees: Math.round((rev.totalPlatformFees || 0) * 100) / 100,
      avgJobFare: Math.round((rev.avgJobFare || 0) * 100) / 100,
      currency: 'INR',
    };

    // ── Step 3: Format quality & trust index metrics ─────────────────────────
    const trust = trustAggregation[0] || {};
    const qualityIndex = {
      totalRatingsCount: trust.totalRatingsCount || 0,
      avgOverallRating: Math.round((trust.avgOverall || 0) * 100) / 100,
      avgPunctuality: Math.round((trust.avgPunctuality || 0) * 100) / 100,
      avgProfessionalism: Math.round((trust.avgProfessionalism || 0) * 100) / 100,
      avgWorkQuality: Math.round((trust.avgWorkQuality || 0) * 100) / 100,
      avgFairPricing: Math.round((trust.avgFairPricing || 0) * 100) / 100,
      onTimeArrivalRate: Math.round((trust.onTimePercentage || 100) * 100) / 100,
    };

    // ── Step 4: Assemble comprehensive response ─────────────────────────────
    return res.status(200).json({
      success: true,
      analytics: {
        users: {
          total: totalUsers,
          active: totalUsers - blockedUsers,
          blocked: blockedUsers,
        },
        mechanics: {
          total: totalMechanics,
          approved: approvedMechanics,
          pending: pendingMechanics,
          rejected: rejectedMechanics,
          suspended: suspendedMechanics,
          online: onlineMechanics,
          onDuty: onDutyMechanics,
        },
        requests: {
          total: totalRequests,
          completed: completedRequests,
          cancelled: cancelledRequests,
          active: activeRequests,
          completionRate: totalRequests > 0
            ? Math.round((completedRequests / totalRequests) * 10000) / 100
            : 0,
        },
        financials,
        qualityIndex,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPendingMechanics,
  verifyMechanic,
  getPlatformAnalytics,
};
