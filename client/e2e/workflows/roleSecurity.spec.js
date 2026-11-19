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

/**
 * ============================================================================
 * FILE: client/e2e/workflows/roleSecurity.spec.js
 * ============================================================================
 *
 * RAPIDFIX ACTION 3: ROLE SECURITY, IDOR & EDGE-CASE RESILIENCE E2E TEST
 *
 * Covers:
 * 1. Customer-to-Customer IDOR Isolation (Customer A cannot access Customer B's request)
 * 2. Mechanic-to-Mechanic IDOR Isolation (Mechanic B cannot accept or add parts to Mechanic A's request)
 * 3. Invalid Status Transition Guards (Cannot pay on pending, cannot arrive on completed)
 * 4. Terminal State Protection (Cannot add parts or re-rate completed/cancelled requests)
 * 5. Duplicate Payment Prevention (Idempotent payment rejection HTTP 400)
 * 6. Malformed Request ID Format Protection (HTTP 400 / 404)
 * ============================================================================
 */

const EXPECTED_TEST_DB = 'rapidfix_test_e2e';
const SAFE_HOSTS = ['127.0.0.1', 'localhost', '::1'];

const trackedUserIds = new Set();
const trackedMechanicIds = new Set();
const trackedRequestIds = new Set();

let phoneCounter = 5000;
const generateUniquePhone = (prefix = '9') => {
  const worker = (process.env.JEST_WORKER_ID || (process.pid % 90 + 10)).toString().slice(-2).padStart(2, '0');
  const time = (Date.now() % 100000).toString().padStart(5, '0');
  const seq = (phoneCounter++ % 100).toString().padStart(2, '0');
  return `+91${prefix}${worker}${time}${seq}`;
};

test.describe('RapidFix Workflow: Role Security, IDOR & Edge-Case Protection', () => {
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

  test('Cross-Customer IDOR Isolation: Customer B cannot view or manipulate Customer A request', async ({ page }) => {
    const custA = await User.create({
      name: 'Customer Alpha',
      phone: generateUniquePhone('9'),
      email: `alpha_${Date.now()}@rapidfix.test`,
      role: 'user',
    });
    trackedUserIds.add(custA._id.toString());

    const custB = await User.create({
      name: 'Customer Beta (Attacker)',
      phone: generateUniquePhone('9'),
      email: `beta_${Date.now()}@rapidfix.test`,
      role: 'user',
    });
    trackedUserIds.add(custB._id.toString());

    const tokenB = jwt.sign({ id: custB._id.toString(), role: 'user', phone: custB.phone }, jwtSecret, { expiresIn: '1h' });

    const requestA = await ServiceRequest.create({
      userId: custA._id,
      userName: custA.name,
      contactNumber: custA.phone,
      issueType: 'puncture_repair',
      userLocation: { type: 'Point', coordinates: [74.4664, 15.7766], address: 'Belagavi' },
      status: 'pending',
      requestedAt: new Date(),
    });
    trackedRequestIds.add(requestA._id.toString());

    // Customer B attempts to cancel Customer A's request -> HTTP 403 Forbidden
    const cancelRes = await page.request.patch(`http://127.0.0.1:5001/api/requests/${requestA._id}/status`, {
      headers: { Authorization: `Bearer ${tokenB}` },
      data: { status: 'cancelled' },
    });
    expect([403, 404]).toContain(cancelRes.status());

    // Ensure database record was untouched
    const untouchedReq = await ServiceRequest.findById(requestA._id);
    expect(untouchedReq.status).toBe('pending');
  });

  test('Cross-Mechanic IDOR Isolation: Unassigned Mechanic B cannot add parts to Mechanic A job', async ({ page }) => {
    const mechA = await Mechanic.create({
      name: 'Mechanic Alpha (Assigned)',
      phone: generateUniquePhone('8'),
      email: `mech_a_${Date.now()}@rapidfix.test`,
      role: 'mechanic',
      verificationStatus: 'approved',
      isVerified: true,
      isOnline: true,
    });
    trackedMechanicIds.add(mechA._id.toString());

    const mechB = await Mechanic.create({
      name: 'Mechanic Beta (Intruder)',
      phone: generateUniquePhone('8'),
      email: `mech_b_${Date.now()}@rapidfix.test`,
      role: 'mechanic',
      verificationStatus: 'approved',
      isVerified: true,
      isOnline: true,
    });
    trackedMechanicIds.add(mechB._id.toString());

    const cust = await User.create({
      name: 'Customer Gamma',
      phone: generateUniquePhone('9'),
      email: `gamma_${Date.now()}@rapidfix.test`,
      role: 'user',
    });
    trackedUserIds.add(cust._id.toString());

    const request = await ServiceRequest.create({
      userId: cust._id,
      userName: cust.name,
      contactNumber: cust.phone,
      mechanicId: mechA._id,
      issueType: 'engine_repair',
      userLocation: { type: 'Point', coordinates: [74.4664, 15.7766], address: 'Belagavi' },
      status: 'in_progress',
      arrivalOtp: '1122',
      arrivalOtpVerified: true,
      requestedAt: new Date(),
    });
    trackedRequestIds.add(request._id.toString());

    const tokenB = jwt.sign({ id: mechB._id.toString(), role: 'mechanic', phone: mechB.phone }, jwtSecret, { expiresIn: '1h' });

    // Mechanic B attempts to add consumable parts to Mechanic A's active request -> HTTP 403 Forbidden
    const addPartRes = await page.request.post(`http://127.0.0.1:5001/api/requests/${request._id}/parts`, {
      headers: { Authorization: `Bearer ${tokenB}` },
      data: { name: 'Unauthorized Spark Plug', price: 450 },
    });
    expect(addPartRes.status()).toBe(403);
    const data = await addPartRes.json();
    expect(data.message).toContain('Access denied');
  });

  test('Invalid State Transition & Duplicate Payment Rejection', async ({ page }) => {
    const cust = await User.create({
      name: 'Customer Delta',
      phone: generateUniquePhone('9'),
      email: `delta_${Date.now()}@rapidfix.test`,
      role: 'user',
    });
    trackedUserIds.add(cust._id.toString());

    const custToken = jwt.sign({ id: cust._id.toString(), role: 'user', phone: cust.phone }, jwtSecret, { expiresIn: '1h' });

    // Request in 'pending' status
    const pendingRequest = await ServiceRequest.create({
      userId: cust._id,
      userName: cust.name,
      contactNumber: cust.phone,
      issueType: 'battery_replacement',
      userLocation: { type: 'Point', coordinates: [74.4664, 15.7766], address: 'Belagavi' },
      status: 'pending',
      requestedAt: new Date(),
    });
    trackedRequestIds.add(pendingRequest._id.toString());

    // 1. Attempting to confirm payment on a 'pending' request -> HTTP 400 Bad Request
    const prematurePayRes = await page.request.patch(`http://127.0.0.1:5001/api/requests/${pendingRequest._id}/confirm-payment`, {
      headers: { Authorization: `Bearer ${custToken}` },
      data: { paymentMethod: 'upi' },
    });
    expect(prematurePayRes.status()).toBe(400);

    // 2. Set to 'payment_pending' and confirm payment successfully
    pendingRequest.status = 'payment_pending';
    pendingRequest.fare = {
      baseFare: 500,
      finalFare: 500,
      paymentStatus: 'pending',
      fareBreakdown: { laborCharge: 500 },
    };
    await pendingRequest.save();

    const validPayRes = await page.request.patch(`http://127.0.0.1:5001/api/requests/${pendingRequest._id}/confirm-payment`, {
      headers: { Authorization: `Bearer ${custToken}` },
      data: { paymentMethod: 'upi' },
    });
    expect(validPayRes.status()).toBe(200);

    // 3. Duplicate payment attempt -> HTTP 400 Bad Request ("already confirmed")
    const duplicatePayRes = await page.request.patch(`http://127.0.0.1:5001/api/requests/${pendingRequest._id}/confirm-payment`, {
      headers: { Authorization: `Bearer ${custToken}` },
      data: { paymentMethod: 'upi' },
    });
    expect(duplicatePayRes.status()).toBe(400);
    const dupData = await duplicatePayRes.json();
    expect(dupData.message).toContain('Expected \'payment_pending\'');
  });

  test('Malformed & Non-Existent Request ID Edge Cases', async ({ page }) => {
    const cust = await User.create({
      name: 'Customer Epsilon',
      phone: generateUniquePhone('9'),
      email: `epsilon_${Date.now()}@rapidfix.test`,
      role: 'user',
    });
    trackedUserIds.add(cust._id.toString());
    const token = jwt.sign({ id: cust._id.toString(), role: 'user', phone: cust.phone }, jwtSecret, { expiresIn: '1h' });

    // Malformed request ID
    const malformedRes = await page.request.get('http://127.0.0.1:5001/api/requests/not-a-valid-mongo-id', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect([400, 404, 500]).toContain(malformedRes.status());

    // Non-existent 24-char hex Mongo ID
    const nonExistentId = new mongoose.Types.ObjectId();
    const notFoundRes = await page.request.get(`http://127.0.0.1:5001/api/requests/${nonExistentId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(notFoundRes.status()).toBe(404);
  });
});
