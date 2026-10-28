/**
 * ============================================================
 * FILE: server/routes/requestRoutes.js
 * ============================================================
 *
 * WHAT IS THIS FILE?
 * This file defines all the URL endpoints for Service Requests
 * (roadside assistance dispatch, tracking, and status lifecycle).
 *
 * HOW ROUTES WORK WITH server.js:
 * In server.js we register:
 *   app.use('/api/requests', require('./routes/requestRoutes'));
 *
 * URL → Controller function mapping:
 *   POST  /api/requests           → requestController.createRequest
 *   GET   /api/requests/active    → requestController.getActiveRequest
 *   GET   /api/requests/:id       → requestController.getRequestById
 *   PATCH /api/requests/:id/status→ requestController.updateRequestStatus
 *
 * ROUTE ORDER MATTERS:
 * /api/requests/active MUST be registered before /api/requests/:id,
 * otherwise Express would treat "active" as an :id parameter.
 *
 * AUTHENTICATION:
 * All service request routes are protected — they require a valid JWT
 * verified by the 'protect' middleware before the controller runs.
 *
 * ============================================================
 */

const express = require('express');
const router = express.Router();

// Auth middleware — verifies JWT before allowing access
const { protect } = require('../middleware/authMiddleware');
const { requestLimiter, statusLimiter } = require('../middleware/rateLimitMiddleware');
const { uploadRequestMedia } = require('../middleware/uploadMiddleware');
const {
  validateCreateRequest,
  validateUpdateStatus,
  validateConfirmPayment,
  validateRateRequest,
} = require('../middleware/validationMiddleware');

// Controller functions — the actual dispatch & lifecycle logic
const {
  createRequest,
  getRequestById,
  updateRequestStatus,
  confirmCustomerPayment,
  acceptRequest,
  declineRequest,
  getActiveRequest,
  rateRequest,
  getUserHistory,
  getMechanicHistory,
  uploadMedia,
  addConsumablePart,
  respondToPartApproval,
} = require('../controllers/requestController');

// ─────────────────────────────────────────────────────────────────────────────
// SERVICE REQUEST ROUTES (All Protected by JWT)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * POST /api/requests/upload-media
 * Uploads an image, video, or recorded voice note to server/uploads/
 */
router.post('/upload-media', protect, uploadRequestMedia.single('file'), uploadMedia);

/**
 * POST /api/requests
 * Creates a new roadside assistance request with user GPS coordinates,
 * issue description, and vehicle snapshot.
 * Protected by rate limiting (max 5 requests per 10 min window).
 */
router.post('/', protect, requestLimiter, validateCreateRequest, createRequest);


/**
 * GET /api/requests/active
 * Fetches the currently ongoing job for the logged-in user or mechanic.
 * Used by frontend on page reload to immediately restore live tracking.
 */
router.get('/active', protect, getActiveRequest);

/**
 * GET /api/requests/user/history (Day 14)
 * Fetches paginated past breakdown requests for the authenticated customer.
 */
router.get('/user/history', protect, getUserHistory);

/**
 * GET /api/requests/mechanic/history (Day 14)
 * Fetches paginated past breakdown jobs and earnings summary for the authenticated mechanic.
 */
router.get('/mechanic/history', protect, getMechanicHistory);

/**
 * GET /api/requests/:id
 * Returns the full details, timestamps, and populated profiles for a request.
 */
router.get('/:id', protect, getRequestById);

/**
 * PATCH /api/requests/:id/accept (Day 33)
 * Atomically claims a pending service request for the authenticated mechanic partner.
 */
router.patch('/:id/accept', protect, statusLimiter, acceptRequest);

/**
 * POST /api/requests/:id/decline (Day 33)
 * Declines an incoming dispatch and reassigns to the next eligible nearby mechanic.
 */
router.post('/:id/decline', protect, statusLimiter, declineRequest);

/**
 * PATCH /api/requests/:id/status
 * Transitions request status (accepted, en_route, arrived, in_progress, payment_pending, completed, cancelled)
 * and validates the 4-digit physical arrival OTP.
 */
router.patch('/:id/status', protect, statusLimiter, validateUpdateStatus, updateRequestStatus);

/**
 * PATCH & POST /api/requests/:id/confirm-payment (Option B Academic Simulation)
 * Customer confirms simulated payment (Cash or UPI) for a payment_pending request.
 * Transitions status to completed, releases mechanic, and finalizes IRDAI tax invoice.
 */
router.patch('/:id/confirm-payment', protect, statusLimiter, validateConfirmPayment, confirmCustomerPayment);
router.post('/:id/confirm-payment', protect, statusLimiter, validateConfirmPayment, confirmCustomerPayment);

/**
 * POST /api/requests/:id/rate (Day 10 & Day 35)
 * Submits multi-dimensional customer rating, review, and optional tip for a completed job.
 * Automatically recalculates the mechanic's lifetime trust score and badge tier.
 */
router.post('/:id/rate', protect, validateRateRequest, rateRequest);
router.patch('/:id/rate', protect, validateRateRequest, rateRequest);

/**
 * POST /api/requests/:id/parts
 * Adds a consumable part with pending customer approval.
 */
router.post('/:id/parts', protect, addConsumablePart);

/**
 * PATCH /api/requests/:id/parts/:partId/approval
 * Customer responds (approves or declines) to an extra part added by the mechanic.
 */
router.patch('/:id/parts/:partId/approval', protect, respondToPartApproval);

module.exports = router;
