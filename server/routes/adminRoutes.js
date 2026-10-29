/**
 * ============================================================
 * FILE: server/routes/adminRoutes.js
 * ============================================================
 *
 * WHAT IS THIS FILE?
 * This is the ROUTE DEFINITION file for administrative endpoints.
 * All routes here are prefixed with /api/admin in server.js.
 *
 * SECURITY & AUTHORIZATION (Strict RBAC):
 * Every route in this file is protected by TWO middleware layers:
 * 1. protect           — Validates JWT signature and expiration
 * 2. authorize('admin') — Ensures req.user.role is strictly 'admin'
 *
 * Any regular user or mechanic attempting to access these routes
 * will be blocked with an HTTP 403 Forbidden response.
 *
 * ROUTES IN THIS FILE:
 * GET   /api/admin/mechanics/pending  → getPendingMechanics
 * PATCH /api/admin/mechanics/:id/verify → verifyMechanic
 * GET   /api/admin/analytics          → getPlatformAnalytics
 * ============================================================
 */

const express = require('express');
const router = express.Router();

const { protect, authorize } = require('../middleware/authMiddleware');
const { validateVerifyMechanic } = require('../middleware/validationMiddleware');
const {
  getPendingMechanics,
  verifyMechanic,
  getPlatformAnalytics,
  getAllDispatches,
  getAllMechanics,
  toggleMechanicSuspension,
  getFinancialLedger,
  recordSettlementRemittance,
  reassignDispatch,
} = require('../controllers/adminController');

// ── Global Admin Route Protection ────────────────────────────────────────────
// Applies to ALL routes defined in this router
router.use(protect);
router.use(authorize('admin'));

// ── Admin Verification & Oversight Endpoints ─────────────────────────────────
router.get('/mechanics/pending', getPendingMechanics);
router.patch('/mechanics/:id/verify', validateVerifyMechanic, verifyMechanic);
router.get('/analytics', getPlatformAnalytics);

// ── Operations Command Center Endpoints ───────────────────────────────────────
router.get('/dispatches', getAllDispatches);
router.get('/mechanics', getAllMechanics);
router.patch('/mechanics/:id/suspend', toggleMechanicSuspension);
router.get('/financials', getFinancialLedger);
router.patch('/requests/:id/settlement', recordSettlementRemittance);
router.patch('/requests/:id/reassign', reassignDispatch);

module.exports = router;

