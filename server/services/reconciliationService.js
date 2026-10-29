/**
 * ============================================================================
 * FILE: server/services/reconciliationService.js
 * ============================================================================
 *
 * WHAT IS THIS FILE?
 * Day 37 Concurrency & State Resilience Reconciler.
 * Provides idempotent background sweeping and boot reconciliation for:
 * 1. Expired reservation leases (sweeps unfinalized claims older than 15s).
 * 2. Inconsistent mechanic duty states (aligns Mechanic.isOnDuty with ServiceRequest).
 * 3. Interrupted completion metrics (safely processes unapplied totalJobsDone increments).
 * 4. Stale admin reassignment pointers (releases old mechanics when request moves on).
 * ============================================================================
 */

const Mechanic = require('../models/Mechanic');
const ServiceRequest = require('../models/ServiceRequest');
const logger = require('../config/logger');

const ACTIVE_STATUSES = ['accepted', 'en_route', 'arrived', 'in_progress', 'payment_pending'];

/**
 * Sweeps expired in-flight reservation leases and orphaned duty locks.
 * Guarantees that a mechanic legitimately assigned to an active ticket is NEVER unlocked.
 */
const reconcileStaleReservations = async () => {
  try {
    const now = new Date();

    // 1. Find mechanics with expired reservation leases
    const expiredMechanics = await Mechanic.find({
      reservationExpiresAt: { $lt: now, $ne: null },
    });

    for (const mech of expiredMechanics) {
      // Authoritative consultation: does a valid active service request exist for this partner?
      const legitimateJob = await ServiceRequest.findOne({
        mechanicId: mech._id,
        status: { $in: ACTIVE_STATUSES },
      });

      if (legitimateJob) {
        // Legitimate active job exists in DB! Finalize projection without unlocking
        await Mechanic.findOneAndUpdate(
          { _id: mech._id, assignmentAttemptId: mech.assignmentAttemptId },
          {
            $set: {
              isOnDuty: true,
              activeJobId: legitimateJob._id,
              reservationExpiresAt: null,
            },
          }
        );
      } else {
        // No active job in DB! Safely release expired reservation
        await Mechanic.findOneAndUpdate(
          {
            _id: mech._id,
            assignmentAttemptId: mech.assignmentAttemptId,
            reservationExpiresAt: { $lt: now },
          },
          {
            $set: {
              isOnDuty: false,
              activeJobId: null,
              assignmentAttemptId: null,
              reservationExpiresAt: null,
            },
          }
        );
        logger.info(`[Reconciliation] Released expired lease for mechanic ${mech._id}`);
      }
    }

    // 2. Reconcile stale admin reassignment pointers (activeJobId reassigned away)
    const onDutyMechanics = await Mechanic.find({
      isOnDuty: true,
      activeJobId: { $ne: null },
    });

    for (const mech of onDutyMechanics) {
      const assignedReq = await ServiceRequest.findById(mech.activeJobId).select('mechanicId status');
      const reassignedAway = assignedReq && String(assignedReq.mechanicId) !== String(mech._id);
      const isTerminal = !assignedReq || ['completed', 'cancelled', 'expired'].includes(assignedReq.status);

      if (reassignedAway || isTerminal) {
        const hasOtherJob = await ServiceRequest.exists({
          _id: { $ne: mech.activeJobId },
          mechanicId: mech._id,
          status: { $in: ACTIVE_STATUSES },
        });

        if (!hasOtherJob) {
          await Mechanic.findOneAndUpdate(
            { _id: mech._id, activeJobId: mech.activeJobId },
            {
              $set: {
                isOnDuty: false,
                activeJobId: null,
                assignmentAttemptId: null,
                reservationExpiresAt: null,
              },
            }
          );
          logger.info(`[Reconciliation] Cleared stale activeJobId pointer for mechanic ${mech._id}`);
        }
      }
    }

    // 3. Reconcile unapplied completion metrics (recoverable idempotent accounting)
    const unappliedCompletions = await ServiceRequest.find({
      status: 'completed',
      mechanicId: { $ne: null },
      metricSettlementStatus: { $ne: 'applied' },
    });

    for (const req of unappliedCompletions) {
      // Step 3a: Idempotent metric increment via processedJobIds ledger (isolated from duty release)
      await Mechanic.findOneAndUpdate(
        {
          _id: req.mechanicId,
          processedJobIds: { $ne: req._id },
        },
        {
          $addToSet: { processedJobIds: req._id },
          $inc: { totalJobsDone: 1 },
        }
      );

      // Step 3b: Guarded duty release - release ONLY if mechanic is still assigned to this exact job and attempt
      if (req.assignmentAttemptId) {
        // Modern record: exact attempt token matching
        await Mechanic.findOneAndUpdate(
          {
            _id: req.mechanicId,
            activeJobId: req._id,
            assignmentAttemptId: req.assignmentAttemptId,
          },
          {
            $set: {
              isOnDuty: false,
              activeJobId: null,
              assignmentAttemptId: null,
              reservationExpiresAt: null,
            },
          }
        );
      } else {
        // Legacy record missing assignmentAttemptId (Case A):
        // Strongest safe ownership predicate:
        // 1. Mechanic's activeJobId MUST match req._id
        // 2. Mechanic MUST NOT have an active assignmentAttemptId (cannot clear newer assignments)
        // 3. No other active jobs exist for this mechanic
        const hasOtherJob = await ServiceRequest.exists({
          _id: { $ne: req._id },
          mechanicId: req.mechanicId,
          status: { $in: ACTIVE_STATUSES },
        });

        if (!hasOtherJob) {
          const legacyReleased = await Mechanic.findOneAndUpdate(
            {
              _id: req.mechanicId,
              activeJobId: req._id,
              $or: [{ assignmentAttemptId: null }, { assignmentAttemptId: { $exists: false } }],
            },
            {
              $set: {
                isOnDuty: false,
                activeJobId: null,
                assignmentAttemptId: null,
                reservationExpiresAt: null,
              },
            }
          );
          if (legacyReleased) {
            logger.info(`[Reconciliation] Safely released legacy duty lock for request ${req._id}`);
          }
        } else {
          logger.warn(`[Reconciliation] Skipped legacy duty-lock release for request ${req._id}: mechanic has another active job`);
        }
      }

      await ServiceRequest.findByIdAndUpdate(req._id, { metricSettlementStatus: 'applied' });
    }
  } catch (err) {
    logger.warn(`[Reconciliation] Sweeper encountered non-fatal error: ${err.message}`);
  }
};

/**
 * Initializes boot reconciliation and recurring 60s background timer.
 */
let sweeperInterval = null;

const startReconciliationSweeper = (intervalMs = 60000) => {
  // Run once immediately on startup
  reconcileStaleReservations();

  // Run on interval
  if (!sweeperInterval) {
    sweeperInterval = setInterval(reconcileStaleReservations, intervalMs);
    if (sweeperInterval.unref) {
      sweeperInterval.unref(); // Allow Node process / test runners to exit cleanly
    }
  }
};

const stopReconciliationSweeper = () => {
  if (sweeperInterval) {
    clearInterval(sweeperInterval);
    sweeperInterval = null;
  }
};

module.exports = {
  reconcileStaleReservations,
  startReconciliationSweeper,
  stopReconciliationSweeper,
};

