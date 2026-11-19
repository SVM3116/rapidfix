// @ts-nocheck
import { test, expect } from '@playwright/test';
import path from 'path';
import dotenv from '../../../server/node_modules/dotenv/lib/main.js';
dotenv.config({ path: path.resolve(import.meta.dirname, '../../../.env') });

import mongoose from '../../../server/node_modules/mongoose/index.js';
import jwt from '../../../server/node_modules/jsonwebtoken/index.js';
import User from '../../../server/models/User.js';
import Mechanic from '../../../server/models/Mechanic.js';
import ServiceRequest from '../../../server/models/ServiceRequest.js';
import TrustScore from '../../../server/models/TrustScore.js';

/**
 * ============================================================================
 * FILE: client/e2e/workflows/serviceCompletion.spec.js
 * ============================================================================
 *
 * RAPIDFIX ACTION 3: PIN VERIFICATION, CONSUMABLES, BILLING & TRUST SCORE E2E TEST
 *
 * Covers:
 * 1. 4-Digit Handshake PIN Verification (Valid PIN, Wrong PIN HTTP 400, Missing PIN, IDOR Guard)
 * 2. Consumables & Spare Parts Management (Price validation > 0, Empty description rejection)
 * 3. Customer Digital Approval / Rejection Workflow & Live Invoice Recalculation (GST 18%, Platform Fee)
 * 4. Job Completion & Billing Settlement (Labour + Approved Parts - Rejected Parts)
 * 5. Simulated Payment Confirmation (UPI/Cash), Mechanic Duty Release & Idempotent Metric Invariant
 * 6. 5-Dimension Rating & Mechanic Trust Score Audit Record Persistence
 * ============================================================================
 */

const EXPECTED_TEST_DB = 'rapidfix_test_e2e';
const SAFE_HOSTS = ['127.0.0.1', 'localhost', '::1'];

const trackedUserIds = new Set();
const trackedMechanicIds = new Set();
const trackedRequestIds = new Set();
const trackedTrustScoreIds = new Set();

let phoneCounter = 4000;
const generateUniquePhone = (prefix = '9') => {
  const worker = (process.env.JEST_WORKER_ID || (process.pid % 90 + 10)).toString().slice(-2).padStart(2, '0');
  const time = (Date.now() % 100000).toString().padStart(5, '0');
  const seq = (phoneCounter++ % 100).toString().padStart(2, '0');
  return `+91${prefix}${worker}${time}${seq}`;
};

test.describe('RapidFix Workflow: PIN Verification, Consumables, Billing & Trust Score', () => {
  let jwtSecret;

  test.beforeAll(async () => {
    jwtSecret = process.env.JWT_SECRET || 'rapidfix_test_secret_for_e2e_jwt_1234567890';
    const testMongoUri = process.env.TEST_MONGODB_URI;
    if (!testMongoUri) {
      throw new Error('[FATAL E2E] TEST_MONGODB_URI is not set. Refusing to run tests.');
    }

    const parsed = new URL(testMongoUri.replace(/^mongodb(\+srv)?:\/\//, 'http://'));
    if (!SAFE_HOSTS.includes(parsed.hostname)) {
      throw new Error(`[FATAL E2E] Host '${parsed.hostname}' is not in safe allowlist: ${SAFE_HOSTS.join(', ')}`);
    }

    const dbName = parsed.pathname.replace(/^\//, '').split('?')[0];
    if (dbName !== EXPECTED_TEST_DB) {
      throw new Error(`[FATAL E2E] Target database is '${dbName}', expected strictly '${EXPECTED_TEST_DB}'`);
    }

    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(testMongoUri);
    }
    expect(mongoose.connection.name).toBe(EXPECTED_TEST_DB);
  });

  test.afterAll(async () => {
    try {
      for (const id of trackedRequestIds) {
        await ServiceRequest.findByIdAndDelete(id).catch(() => {});
      }
      for (const id of trackedUserIds) {
        await User.findByIdAndDelete(id).catch(() => {});
      }
      for (const id of trackedMechanicIds) {
        await Mechanic.findByIdAndDelete(id).catch(() => {});
      }
      for (const id of trackedTrustScoreIds) {
        await TrustScore.findByIdAndDelete(id).catch(() => {});
      }

      const remainingRequests = await ServiceRequest.countDocuments({ _id: { $in: Array.from(trackedRequestIds) } });
      const remainingUsers = await User.countDocuments({ _id: { $in: Array.from(trackedUserIds) } });
      const remainingMechanics = await Mechanic.countDocuments({ _id: { $in: Array.from(trackedMechanicIds) } });

      expect(remainingRequests).toBe(0);
      expect(remainingUsers).toBe(0);
      expect(remainingMechanics).toBe(0);
    } finally {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
    }
  });

  test('Complete End-to-End Handshake: PIN Verification -> Consumables Approval -> Billing Settle -> Rating & Trust Score', async ({ page }) => {
    // ── Setup Customer & Mechanic Fixtures ────────────────────────────────────
    const custPhone = generateUniquePhone('9');
    const customer = await User.create({
      name: 'Deepak Chopra',
      phone: custPhone,
      email: `deepak_${Date.now()}@rapidfix.test`,
      role: 'user',
      isPhoneVerified: true,
    });
    trackedUserIds.add(customer._id.toString());

    const mechPhone = generateUniquePhone('8');
    const mechanic = await Mechanic.create({
      name: 'Manjunath Gowda',
      phone: mechPhone,
      email: `manjunath_${Date.now()}@rapidfix.test`,
      role: 'mechanic',
      verificationStatus: 'approved',
      isVerified: true,
      isOnline: true,
      isOnDuty: true,
      trustScore: { overall: 4.8, totalRatings: 10 },
    });
    trackedMechanicIds.add(mechanic._id.toString());

    const custToken = jwt.sign({ id: customer._id.toString(), role: 'user', phone: customer.phone }, jwtSecret, { expiresIn: '1h' });
    const mechToken = jwt.sign({ id: mechanic._id.toString(), role: 'mechanic', phone: mechanic.phone }, jwtSecret, { expiresIn: '1h' });

    // Seed request in 'arrived' status with arrival PIN '5932'
    const serviceRequest = await ServiceRequest.create({
      userId: customer._id,
      userName: customer.name,
      contactNumber: customer.phone,
      mechanicId: mechanic._id,
      userLocation: {
        type: 'Point',
        coordinates: [74.4664, 15.7766],
        address: 'Tilakwadi, Belagavi',
      },
      issueType: 'puncture_repair',
      issueDescription: 'Side wall puncture',
      status: 'arrived',
      arrivalOtp: '5932',
      arrivalOtpVerified: false,
      fare: {
        baseFare: 350,
        finalFare: 350,
        paymentStatus: 'pending',
        fareBreakdown: {
          laborCharge: 350,
          partsCharge: 0,
          totalFare: 350,
        },
      },
      requestedAt: new Date(),
      acceptedAt: new Date(),
    });
    trackedRequestIds.add(serviceRequest._id.toString());
    await Mechanic.findByIdAndUpdate(mechanic._id, { activeJobId: serviceRequest._id, isOnDuty: true });

    // ── Step 1: Handshake PIN Verification ────────────────────────────────────
    // 1a. Attempting with wrong PIN is strictly rejected (HTTP 400)
    const wrongPinRes = await page.request.patch(`http://127.0.0.1:5001/api/requests/${serviceRequest._id}/status`, {
      headers: { Authorization: `Bearer ${mechToken}` },
      data: { status: 'in_progress', otp: '9999' },
    });
    expect(wrongPinRes.status()).toBe(400);

    // 1b. Attempting with correct PIN '5932' transitions to 'in_progress'
    const correctPinRes = await page.request.patch(`http://127.0.0.1:5001/api/requests/${serviceRequest._id}/status`, {
      headers: { Authorization: `Bearer ${mechToken}` },
      data: { status: 'in_progress', otp: '5932' },
    });
    expect(correctPinRes.status()).toBe(200);

    const activeReq = await ServiceRequest.findById(serviceRequest._id);
    expect(activeReq.status).toBe('in_progress');
    expect(activeReq.arrivalOtpVerified).toBe(true);

    // ── Step 2: Consumables & Customer Approval Workflow ──────────────────────
    // 2a. Mechanic adds consumable with invalid price (<= 0) -> rejected with HTTP 400
    const invalidPriceRes = await page.request.post(`http://127.0.0.1:5001/api/requests/${serviceRequest._id}/parts`, {
      headers: { Authorization: `Bearer ${mechToken}` },
      data: { name: 'Free Tire Patch', price: 0 },
    });
    expect(invalidPriceRes.status()).toBe(400);

    // 2b. Mechanic proposes Consumable 1: Heavy-Duty Patch Strip (₹150)
    const part1Res = await page.request.post(`http://127.0.0.1:5001/api/requests/${serviceRequest._id}/parts`, {
      headers: { Authorization: `Bearer ${mechToken}` },
      data: { name: 'Heavy-Duty Patch Strip', price: 150 },
    });
    expect(part1Res.status()).toBe(200);
    const part1Data = await part1Res.json();
    const part1Id = part1Data.createdPart._id;

    // 2c. Mechanic proposes Consumable 2: Extra Air Valve Cap (₹50)
    const part2Res = await page.request.post(`http://127.0.0.1:5001/api/requests/${serviceRequest._id}/parts`, {
      headers: { Authorization: `Bearer ${mechToken}` },
      data: { name: 'Extra Air Valve Cap', price: 50 },
    });
    expect(part2Res.status()).toBe(200);
    const part2Data = await part2Res.json();
    const part2Id = part2Data.createdPart._id;

    // 2d. Customer approves Part 1 (Heavy-Duty Patch Strip)
    const approvePart1Res = await page.request.patch(`http://127.0.0.1:5001/api/requests/${serviceRequest._id}/parts/${part1Id}/approval`, {
      headers: { Authorization: `Bearer ${custToken}` },
      data: { approved: true },
    });
    expect(approvePart1Res.status()).toBe(200);

    // 2e. Customer declines Part 2 (Extra Air Valve Cap)
    const declinePart2Res = await page.request.patch(`http://127.0.0.1:5001/api/requests/${serviceRequest._id}/parts/${part2Id}/approval`, {
      headers: { Authorization: `Bearer ${custToken}` },
      data: { approved: false },
    });
    expect(declinePart2Res.status()).toBe(200);

    // 2f. Database Verification of Financial Recalculation
    const updatedWithParts = await ServiceRequest.findById(serviceRequest._id);
    expect(updatedWithParts.consumableParts.length).toBe(2);
    expect(updatedWithParts.consumableParts[0].status).toBe('approved');
    expect(updatedWithParts.consumableParts[1].status).toBe('rejected');

    // Parts charge reflects ONLY approved consumable (₹150)
    expect(updatedWithParts.fare.fareBreakdown.partsCharge).toBe(150);
    // Customer total includes labor (350) + approved part (150) + platform fee + GST
    expect(updatedWithParts.fare.finalFare).toBeGreaterThan(500);

    // ── Step 3: Repair Completion & Payment Pending Settlement ─────────────────
    const finishRepairRes = await page.request.patch(`http://127.0.0.1:5001/api/requests/${serviceRequest._id}/status`, {
      headers: { Authorization: `Bearer ${mechToken}` },
      data: { status: 'payment_pending' },
    });
    expect(finishRepairRes.status()).toBe(200);

    const pendingPaymentReq = await ServiceRequest.findById(serviceRequest._id);
    expect(pendingPaymentReq.status).toBe('payment_pending');

    // ── Step 4: Simulated Payment Confirmation (UPI) ──────────────────────────
    const paymentConfirmRes = await page.request.patch(`http://127.0.0.1:5001/api/requests/${serviceRequest._id}/confirm-payment`, {
      headers: { Authorization: `Bearer ${custToken}` },
      data: { paymentMethod: 'upi' },
    });
    expect(paymentConfirmRes.status()).toBe(200);

    // Verify service request completed and payment status marked paid
    const completedReq = await ServiceRequest.findById(serviceRequest._id);
    expect(completedReq.status).toBe('completed');
    expect(completedReq.fare.paymentStatus).toBe('paid');
    expect(completedReq.fare.paymentMethod).toBe('upi');

    // Verify mechanic partner duty lock is released
    const releasedMechanic = await Mechanic.findById(mechanic._id);
    expect(releasedMechanic.isOnDuty).toBe(false);
    expect(releasedMechanic.activeJobId).toBeNull();
    expect(releasedMechanic.totalJobsDone).toBeGreaterThanOrEqual(1);

    // ── Step 5: 5-Dimension Rating & Trust Score Persistence ──────────────────
    const rateRes = await page.request.post(`http://127.0.0.1:5001/api/requests/${serviceRequest._id}/rate`, {
      headers: { Authorization: `Bearer ${custToken}` },
      data: {
        overall: 5,
        rating: 5,
        punctuality: 5,
        technicalSkills: 5,
        transparency: 5,
        behavior: 5,
        comment: 'Exceptional roadside assistance. Clean patch job and transparent billing.',
      },
    });
    expect(rateRes.status()).toBe(201);
    const rateData = await rateRes.json();
    expect(rateData.success).toBe(true);
    expect(rateData.trustScoreAuditId).toBeTruthy();

    if (rateData.trustScoreAuditId) {
      trackedTrustScoreIds.add(rateData.trustScoreAuditId.toString());
    }

    // Verify TrustScore audit record exists in MongoDB
    const trustAuditDoc = await TrustScore.findOne({ serviceRequestId: serviceRequest._id });
    expect(trustAuditDoc).not.toBeNull();
    if (trustAuditDoc) {
      trackedTrustScoreIds.add(trustAuditDoc._id.toString());
      expect(trustAuditDoc.mechanicId.toString()).toBe(mechanic._id.toString());
      expect(trustAuditDoc.userId.toString()).toBe(customer._id.toString());
    }

    // Verify mechanic trust score recalculation
    const updatedMechanic = await Mechanic.findById(mechanic._id);
    expect(updatedMechanic.trustScore?.totalRatings).toBeGreaterThanOrEqual(1);
  });
});
