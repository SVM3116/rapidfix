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
const crypto = require('crypto');
const Mechanic = require('../models/Mechanic');
const User = require('../models/User');
const ServiceRequest = require('../models/ServiceRequest');
const TrustScore = require('../models/TrustScore');
const notificationService = require('../services/notificationService');

/**
 * Escapes regex metacharacters in user search queries to ensure
 * queries are evaluated as literal substring matches and prevent ReDoS.
 */
const escapeRegex = (text) => {
  if (typeof text !== 'string') return '';
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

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

    // Text search on name, phone, shopName, or workshopName (validated & escaped against ReDoS)
    if (req.query.search !== undefined && req.query.search !== null) {
      if (typeof req.query.search !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Search query must be a string.',
        });
      }
      const rawSearch = req.query.search.trim();
      if (rawSearch.length > 100) {
        return res.status(400).json({
          success: false,
          message: 'Search query cannot exceed 100 characters.',
        });
      }
      if (rawSearch.length > 0) {
        const searchRegex = new RegExp(escapeRegex(rawSearch), 'i');
        filter.$or = [
          { name: searchRegex },
          { phone: searchRegex },
          { shopName: searchRegex },
          { workshopName: searchRegex },
        ];
      }
    }

    // ── Step 2: Query database with pagination and field projection ─────────
    const [mechanics, total] = await Promise.all([
      Mechanic.find(filter)
        .select(
          '_id name phone email shopName workshopName shopAddress address skills experienceYears ' +
          'aadharNumber drivingLicenceNo panNumber profilePhoto documents ' +
          'ownVehicleType ownVehicleTypes ownVehicleNumber ownVehicleModel ' +
          'verificationStatus isVerified rejectionReason adminNote createdAt'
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
      mechanic.rejectionReason = '';
      mechanic.adminNote = note || '';
    } else {
      // Rejection or suspension revokes verified badge and forces offline
      mechanic.isVerified = false;
      mechanic.isOnline = false;
      mechanic.isOnDuty = false;
      mechanic.rejectionReason = note || rejectionReason || 'Application rejected by administrator.';
      mechanic.adminNote = note || rejectionReason || '';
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

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * CONTROLLER 4: getAllDispatches
 * ─────────────────────────────────────────────────────────────────────────────
 * GET /api/admin/dispatches
 * Fetches all service requests across citywide operations with filters
 */
const getAllDispatches = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 25));
    const skip = (page - 1) * limit;

    const filter = {};
    const statusQuery = (req.query.status || 'all').toLowerCase();
    if (statusQuery === 'active') {
      filter.status = { $in: ['pending', 'accepted', 'en_route', 'arrived', 'in_progress'] };
    } else if (statusQuery !== 'all' && statusQuery.trim()) {
      filter.status = statusQuery.trim();
    }

    if (req.query.issueType && req.query.issueType !== 'all') {
      filter.issueType = req.query.issueType.trim();
    }

    // Text search on vehicle or location (validated & escaped against ReDoS)
    if (req.query.search !== undefined && req.query.search !== null) {
      if (typeof req.query.search !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Search query must be a string.',
        });
      }
      const rawSearch = req.query.search.trim();
      if (rawSearch.length > 100) {
        return res.status(400).json({
          success: false,
          message: 'Search query cannot exceed 100 characters.',
        });
      }
      if (rawSearch.length > 0) {
        const searchRegex = new RegExp(escapeRegex(rawSearch), 'i');
        filter.$or = [
          { 'vehicle.registrationNo': searchRegex },
          { 'vehicleSnapshot.registrationNo': searchRegex },
          { 'vehicle.model': searchRegex },
          { 'vehicleSnapshot.model': searchRegex },
          { 'location.address': searchRegex },
          { 'userLocation.address': searchRegex },
          { issueDescription: searchRegex },
        ];
      }
    }

    const [total, rawRequests] = await Promise.all([
      ServiceRequest.countDocuments(filter),
      ServiceRequest.find(filter)
        .populate('userId', 'name phone email')
        .populate('mechanicId', 'name phone workshopName ownVehicleTypes ownVehicleNumber ownVehicleModel currentLocation')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    const requests = rawRequests.map((r) => ({
      ...r,
      user: r.userId || null,
      mechanic: r.mechanicId || null,
    }));

    res.status(200).json({
      success: true,
      count: requests.length,
      total,
      totalPages: Math.ceil(total / limit) || 1,
      currentPage: page,
      dispatches: requests,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * CONTROLLER 5: getAllMechanics
 * ─────────────────────────────────────────────────────────────────────────────
 * GET /api/admin/mechanics
 * Fetches all mechanics with comprehensive status and fleet filtering
 */
const getAllMechanics = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 25));
    const skip = (page - 1) * limit;

    const filter = {};
    const statusQuery = (req.query.status || 'all').toLowerCase();
    if (statusQuery !== 'all' && statusQuery.trim()) {
      filter.verificationStatus = statusQuery.trim();
    }

    const dutyQuery = (req.query.duty || 'all').toLowerCase();
    if (dutyQuery === 'online') {
      filter.isOnline = true;
    } else if (dutyQuery === 'on_duty') {
      filter.isOnDuty = true;
    } else if (dutyQuery === 'offline') {
      filter.isOnline = false;
    }

    if (req.query.vehicle && req.query.vehicle !== 'all') {
      filter.ownVehicleTypes = req.query.vehicle.trim();
    }

    if (req.query.skill && req.query.skill !== 'all') {
      filter.skills = req.query.skill.trim();
    }

    // Text search on partner profile & fleet details (validated & escaped against ReDoS)
    if (req.query.search !== undefined && req.query.search !== null) {
      if (typeof req.query.search !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Search query must be a string.',
        });
      }
      const rawSearch = req.query.search.trim();
      if (rawSearch.length > 100) {
        return res.status(400).json({
          success: false,
          message: 'Search query cannot exceed 100 characters.',
        });
      }
      if (rawSearch.length > 0) {
        const searchRegex = new RegExp(escapeRegex(rawSearch), 'i');
        filter.$or = [
          { name: searchRegex },
          { phone: searchRegex },
          { shopName: searchRegex },
          { workshopName: searchRegex },
          { ownVehicleNumber: searchRegex },
          { ownVehicleModel: searchRegex },
        ];
      }
    }

    const [total, mechanics] = await Promise.all([
      Mechanic.countDocuments(filter),
      Mechanic.find(filter)
        .select('-fcmToken -arrivalOtp -password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    res.status(200).json({
      success: true,
      count: mechanics.length,
      total,
      totalPages: Math.ceil(total / limit) || 1,
      currentPage: page,
      mechanics,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * CONTROLLER 6: toggleMechanicSuspension
 * ─────────────────────────────────────────────────────────────────────────────
 * PATCH /api/admin/mechanics/:id/suspend
 * Suspends or reactivates a partner account
 */
const toggleMechanicSuspension = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { action, reason } = req.body;
    const adminId = req.user.id;

    const mechanic = await Mechanic.findById(id);
    if (!mechanic) {
      return res.status(404).json({ success: false, message: 'Mechanic not found' });
    }

    if (action === 'suspend') {
      mechanic.verificationStatus = 'suspended';
      mechanic.isVerified = false;
      mechanic.isOnline = false;
      mechanic.isOnDuty = false;
      mechanic.adminNote = reason || 'Suspended by operations administrator';
      mechanic.rejectionReason = reason || 'Partner account suspended due to compliance review.';
    } else if (action === 'reactivate') {
      mechanic.verificationStatus = 'approved';
      mechanic.isVerified = true;
      mechanic.rejectionReason = '';
      mechanic.adminNote = reason || 'Reactivated by operations administrator';
    }
    mechanic.verifiedBy = adminId;
    mechanic.verifiedAt = new Date();

    await mechanic.save();

    res.status(200).json({
      success: true,
      message: `Mechanic ${action === 'suspend' ? 'suspended' : 'reactivated'} successfully.`,
      mechanic: {
        _id: mechanic._id,
        name: mechanic.name,
        phone: mechanic.phone,
        verificationStatus: mechanic.verificationStatus,
        isVerified: mechanic.isVerified,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * CONTROLLER 7: getFinancialLedger
 * ─────────────────────────────────────────────────────────────────────────────
 * GET /api/admin/financials
 * Aggregates platform fee collection, GST compliance, and transaction history
 */
const getFinancialLedger = async (req, res, next) => {
  try {
    const [completedSummary, rawTransactions] = await Promise.all([
      ServiceRequest.aggregate([
        { $match: { status: 'completed' } },
        {
          $group: {
            _id: null,
            totalGMV: { $sum: '$fare.finalFare' },
            totalPlatformFees: { $sum: '$fare.fareBreakdown.platformFee' },
            totalGst: { $sum: '$fare.fareBreakdown.gst' },
            totalCgst: { $sum: '$fare.fareBreakdown.cgst' },
            totalSgst: { $sum: '$fare.fareBreakdown.sgst' },
            totalLabor: { $sum: '$fare.fareBreakdown.laborCharge' },
            totalParts: { $sum: '$fare.fareBreakdown.partsCharge' },
            totalMechanicCommission: { $sum: '$fare.fareBreakdown.mechanicCommission' },
            totalNetPartnerPayout: { $sum: '$fare.fareBreakdown.netMechanicPayout' },
            totalTips: { $sum: '$fare.fareBreakdown.tip' },
            totalCashCollected: { $sum: '$fare.cashCollected' },
            totalPlatformSettlementObligation: { $sum: '$fare.platformSettlementObligation' },
            totalAmountRemitted: { $sum: '$fare.amountRemitted' },
            totalAmountVerified: { $sum: '$fare.amountVerified' },
            completedJobsCount: { $sum: 1 },
          },
        },
      ]),
      ServiceRequest.find({ status: 'completed' })
        .populate('userId', 'name phone email')
        .populate('mechanicId', 'name phone workshopName')
        .sort({ completedAt: -1, createdAt: -1 })
        .limit(20)
        .lean(),
    ]);

    const recentTransactions = (rawTransactions || []).map((tx) => ({
      ...tx,
      user: tx.userId || null,
      mechanic: tx.mechanicId || null,
    }));

    const summary = completedSummary[0] || {
      totalGMV: 0,
      totalPlatformFees: 0,
      totalGst: 0,
      totalCgst: 0,
      totalSgst: 0,
      totalLabor: 0,
      totalParts: 0,
      totalMechanicCommission: 0,
      totalNetPartnerPayout: 0,
      totalTips: 0,
      totalCashCollected: 0,
      totalPlatformSettlementObligation: 0,
      totalAmountRemitted: 0,
      totalAmountVerified: 0,
      completedJobsCount: 0,
    };

    const totalGMV = Math.round((summary.totalGMV || 0) * 100) / 100;
    const totalPlatformFees = Math.round((summary.totalPlatformFees || 0) * 100) / 100;
    const totalGst = Math.round((summary.totalGst || 0) * 100) / 100;
    const totalCgst = Math.round((summary.totalCgst || 0) * 100) / 100;
    const totalSgst = Math.round((summary.totalSgst || 0) * 100) / 100;
    const totalLabor = Math.round((summary.totalLabor || 0) * 100) / 100;
    const totalParts = Math.round((summary.totalParts || 0) * 100) / 100;
    const totalMechanicCommission = Math.round((summary.totalMechanicCommission || 0) * 100) / 100;
    const totalTips = Math.round((summary.totalTips || 0) * 100) / 100;
    const netPartnerPayout = summary.totalNetPartnerPayout
      ? Math.round(summary.totalNetPartnerPayout * 100) / 100
      : Math.round(((totalLabor - totalMechanicCommission) + totalParts + totalTips) * 100) / 100;

    const totalCashCollected = Math.round((summary.totalCashCollected || 0) * 100) / 100;
    const totalPlatformSettlementObligation = Math.round((summary.totalPlatformSettlementObligation || 0) * 100) / 100;
    const totalAmountRemitted = Math.round((summary.totalAmountRemitted || 0) * 100) / 100;
    const totalAmountVerified = Math.round((summary.totalAmountVerified || 0) * 100) / 100;
    const pendingSettlement = Math.max(0, Math.round((totalPlatformSettlementObligation - totalAmountVerified) * 100) / 100);

    res.status(200).json({
      success: true,
      ledger: {
        summary: {
          totalGMV,
          totalPlatformFees,
          totalGst,
          totalCgst,
          totalSgst,
          totalLabor,
          totalParts,
          totalMechanicCommission,
          mechanicCommissionRate: 0.15,
          totalTips,
          netPartnerPayout,
          completedJobsCount: summary.completedJobsCount || 0,
          averageTicket: summary.completedJobsCount > 0 ? Math.round((totalGMV / summary.completedJobsCount) * 100) / 100 : 0,
          cashSettlement: {
            totalCashCollected,
            platformSettlementObligation: totalPlatformSettlementObligation,
            amountRemitted: totalAmountRemitted,
            amountVerified: totalAmountVerified,
            pendingSettlement,
          },
        },
        recentTransactions,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/admin/requests/:id/settlement
 * Records partner cash remittance and administrative reconciliation.
 * Updates settlementStatus ('collected' -> 'partially_settled' -> 'settled').
 */
const recordSettlementRemittance = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { amount, method, reference, notes, isVerified = true } = req.body;

    const remittanceAmount = Number(amount);
    if (isNaN(remittanceAmount) || remittanceAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid positive remittance amount is required.',
      });
    }

    const serviceRequest = await ServiceRequest.findById(id);
    if (!serviceRequest) {
      return res.status(404).json({ success: false, message: 'Service request not found.' });
    }

    if (!serviceRequest.fare) {
      serviceRequest.fare = {};
    }

    const currentRemitted = Number(serviceRequest.fare.amountRemitted || 0);
    const currentVerified = Number(serviceRequest.fare.amountVerified || 0);
    const obligation = Number(serviceRequest.fare.platformSettlementObligation || 0);

    const newRemitted = Math.round((currentRemitted + remittanceAmount) * 100) / 100;
    const newVerified = isVerified ? Math.round((currentVerified + remittanceAmount) * 100) / 100 : currentVerified;

    serviceRequest.fare.amountRemitted = newRemitted;
    serviceRequest.fare.amountVerified = newVerified;

    if (newVerified >= obligation && obligation > 0) {
      serviceRequest.fare.settlementStatus = 'settled';
      if (newVerified > obligation) {
        serviceRequest.fare.unappliedCredit = Math.round((newVerified - obligation) * 100) / 100;
      }
    } else if (newVerified > 0) {
      serviceRequest.fare.settlementStatus = 'partially_settled';
    } else if (serviceRequest.fare.cashCollected > 0) {
      serviceRequest.fare.settlementStatus = 'collected';
    }

    const entry = {
      entryId: `REM-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      amount: remittanceAmount,
      remittedAt: new Date(),
      remittedBy: serviceRequest.mechanicId,
      method: method || 'cash_deposit',
      reference: reference || '',
      notes: notes || '',
      isVerified: Boolean(isVerified),
      verifiedBy: req.user?._id || null,
      verifiedAt: isVerified ? new Date() : null,
    };

    if (!Array.isArray(serviceRequest.fare.settlementLedger)) {
      serviceRequest.fare.settlementLedger = [];
    }
    serviceRequest.fare.settlementLedger.push(entry);

    await serviceRequest.save();

    res.status(200).json({
      success: true,
      message: `Settlement remittance of ₹${remittanceAmount} recorded successfully. Status: ${serviceRequest.fare.settlementStatus}`,
      data: {
        settlementStatus: serviceRequest.fare.settlementStatus,
        platformSettlementObligation: serviceRequest.fare.platformSettlementObligation,
        amountRemitted: serviceRequest.fare.amountRemitted,
        amountVerified: serviceRequest.fare.amountVerified,
        unappliedCredit: serviceRequest.fare.unappliedCredit || 0,
        settlementLedger: serviceRequest.fare.settlementLedger,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * CONTROLLER 9: reassignDispatch
 * ─────────────────────────────────────────────────────────────────────────────
 * PATCH /api/admin/requests/:id/reassign
 * Privileged emergency reassignment of an active roadside dispatch.
 * 
 * VALIDATION RULES:
 * - Caller must be verified admin (enforced by route middleware)
 * - Request must exist and be in reassignable status (pending, accepted, en_route, arrived, in_progress)
 * - Target mechanic must exist, be approved, and not suspended
 * - Concurrency protection: atomic update with audit record
 * - Emits dual-channel real-time notifications via Socket.IO
 */
const reassignDispatch = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { targetMechanicId, reason } = req.body;

    if (!targetMechanicId) {
      return res.status(400).json({
        success: false,
        message: 'targetMechanicId is required for reassignment.',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(targetMechanicId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid incident or mechanic ID format.',
      });
    }

    const request = await ServiceRequest.findById(id);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found.',
      });
    }

    const reassignableStatuses = ['pending', 'accepted', 'en_route', 'arrived', 'in_progress'];
    if (!reassignableStatuses.includes(request.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot reassign request with status "${request.status}". Only active requests can be reassigned.`,
      });
    }

    const targetMechanic = await Mechanic.findById(targetMechanicId);
    if (!targetMechanic) {
      return res.status(404).json({
        success: false,
        message: 'Target mechanic partner not found.',
      });
    }

    if (targetMechanic.verificationStatus !== 'approved' && !targetMechanic.isApproved) {
      return res.status(400).json({
        success: false,
        message: 'Target mechanic is not KYC-approved.',
      });
    }

    if (targetMechanic.isSuspended) {
      return res.status(400).json({
        success: false,
        message: 'Target mechanic account is currently suspended.',
      });
    }

    const previousMechanicId = request.mechanicId ? request.mechanicId.toString() : null;

    if (previousMechanicId === targetMechanicId.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Incident is already assigned to this mechanic.',
      });
    }

    // ── DAY 37: 3-STEP ATOMIC REASSIGNMENT WITH ATTEMPT GUARD & COMPENSATION ──
    const assignmentAttemptId = crypto.randomUUID();
    const leaseExpiry = new Date(Date.now() + 15000);

    // Step 1: Atomically reserve target mechanic
    const reservedTarget = await Mechanic.findOneAndUpdate(
      {
        _id: targetMechanicId,
        isOnline: true,
        verificationStatus: 'approved',
        isOnDuty: false,
        $or: [{ activeJobId: null }, { activeJobId: { $exists: false } }],
      },
      {
        $set: {
          isOnDuty: true,
          activeJobId: id,
          assignmentAttemptId,
          reservationExpiresAt: leaseExpiry,
        },
      },
      { new: true }
    );

    if (!reservedTarget) {
      return res.status(400).json({
        success: false,
        message: 'Target mechanic is currently on duty with another active job or offline.',
      });
    }

    // Step 2: Atomically pivot ServiceRequest to new mechanic
    const pivotQuery = {
      _id: id,
      status: { $in: reassignableStatuses },
    };
    if (previousMechanicId) {
      pivotQuery.mechanicId = previousMechanicId;
    }

    const nextStatus = (request.status === 'en_route' || request.status === 'arrived') ? 'accepted' : request.status;
    const updatedRequest = await ServiceRequest.findOneAndUpdate(
      pivotQuery,
      {
        $set: {
          mechanicId: targetMechanicId,
          assignmentAttemptId,
          status: nextStatus,
          acceptedAt: new Date(),
          assignedAt: new Date(),
        },
        $push: {
          assignedMechanics: {
            mechanicId: targetMechanicId,
            assignedAt: new Date(),
          },
          adminNotes: {
            action: 'emergency_reassign',
            performedBy: req.user?._id || 'admin',
            previousMechanicId,
            newMechanicId: targetMechanicId,
            reason: reason || 'Administrative emergency reassignment',
            timestamp: new Date(),
          },
        },
      },
      { new: true }
    );

    if (!updatedRequest) {
      // Pivot failed: state changed or cancelled. Roll back target mechanic reservation!
      await Mechanic.findOneAndUpdate(
        { _id: targetMechanicId, activeJobId: id, assignmentAttemptId },
        { $set: { isOnDuty: false, activeJobId: null, assignmentAttemptId: null, reservationExpiresAt: null } }
      );

      return res.status(409).json({
        success: false,
        message: 'Reassignment conflict: request state changed or was cancelled by user.',
      });
    }

    // Finalize lease on target mechanic
    await Mechanic.findOneAndUpdate(
      { _id: targetMechanicId, activeJobId: id, assignmentAttemptId },
      { $set: { reservationExpiresAt: null } }
    );

    // Step 3: Release previous mechanic safely (only if no other active job exists)
    if (previousMechanicId) {
      const hasOther = await ServiceRequest.exists({
        _id: { $ne: id },
        mechanicId: previousMechanicId,
        status: { $in: ['accepted', 'en_route', 'arrived', 'in_progress', 'payment_pending'] },
      });

      if (!hasOther) {
        await Mechanic.findOneAndUpdate(
          { _id: previousMechanicId, activeJobId: id },
          { $set: { isOnDuty: false, activeJobId: null, assignmentAttemptId: null, reservationExpiresAt: null } }
        );
      }
    }

    const populatedRequest = await ServiceRequest.findById(id)
      .populate('userId', 'name phone email')
      .populate('mechanicId', 'name phone workshopName ownVehicleTypes ownVehicleNumber ownVehicleModel currentLocation')
      .lean();

    // Socket.IO real-time notifications
    try {
      const io = req.app.get('io');
      if (io) {
        // Broadcast to request room
        io.to(`request_${id}`).emit('request_reassigned', {
          requestId: id,
          mechanic: populatedRequest.mechanicId,
          reason,
          timestamp: new Date().toISOString(),
        });
        io.to(`request_${id}`).emit('request_status_updated', {
          requestId: id,
          status: populatedRequest.status,
          mechanic: populatedRequest.mechanicId,
        });

        // Notify new mechanic on private channel
        io.to(`mechanic_${targetMechanicId}`).emit('dispatch_alert', {
          request: populatedRequest,
          isReassignment: true,
          message: 'Emergency Dispatch Reassigned to You by Operations HQ',
        });

        // Trigger FCM push notification to reassigned mechanic if token present
        if (targetMechanic && targetMechanic.fcmToken) {
          notificationService.sendPushNotification(
            targetMechanic.fcmToken,
            'RapidFix: Emergency Reassignment',
            `Dispatch #${String(id).slice(-6)} has been reassigned to you by Operations HQ. Tap to view details.`,
            {
              requestId: String(id),
              type: 'dispatch_reassigned',
              click_action: `/mechanic/alert?requestId=${id}`,
              link: `/mechanic/alert?requestId=${id}`,
            }
          ).catch((pushErr) => {
            console.warn('[reassignDispatch] Push notification delivery notice:', pushErr.message);
          });
        }

        // Notify previous mechanic on private channel
        if (previousMechanicId) {
          io.to(`mechanic_${previousMechanicId}`).emit('dispatch_reassigned_away', {
            requestId: id,
            message: 'This dispatch has been reassigned by Operations HQ.',
          });
        }
      }
    } catch (socketErr) {
      console.warn('[reassignDispatch] Socket broadcast notice:', socketErr.message);
    }

    res.status(200).json({
      success: true,
      message: `Incident successfully reassigned to ${targetMechanic.name || 'mechanic'}.`,
      request: {
        ...populatedRequest,
        user: populatedRequest.userId || null,
        mechanic: populatedRequest.mechanicId || null,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPendingMechanics,
  verifyMechanic,
  getPlatformAnalytics,
  getAllDispatches,
  getAllMechanics,
  toggleMechanicSuspension,
  getFinancialLedger,
  recordSettlementRemittance,
  reassignDispatch,
};
