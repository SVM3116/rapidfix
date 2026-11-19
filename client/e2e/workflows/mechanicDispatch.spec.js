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
 * FILE: client/e2e/workflows/mechanicDispatch.spec.js
 * ============================================================================
 *
 * RAPIDFIX ACTION 3: MECHANIC DISPATCH, EXPIRY & REASSIGNMENT E2E TEST
 *
 * Covers:
 * 1. Mechanic Authentication & Shift Dashboard Launch
 * 2. Real-Time Duty Switch (Online / Available status synchronization)
 * 3. Authoritative Dispatch Offer Reception & Acceptance
 * 4. 120-Second Server-Enforced Dispatch Expiry (HTTP 410 Gone)
 * 5. Decline & Auto-Reassignment to Next Partner (Stale Decline Rejection HTTP 403)
 * 6. Turn-by-Turn Navigation & Arrival Milestone
 * ============================================================================
 */

const EXPECTED_TEST_DB = 'rapidfix_test_e2e';
const SAFE_HOSTS = ['127.0.0.1', 'localhost', '::1'];

const trackedMechanicIds = new Set();
const trackedUserIds = new Set();
const trackedRequestIds = new Set();

let phoneCounter = 3000;
const generateUniquePhone = (prefix = '8') => {
  const worker = (process.env.JEST_WORKER_ID || (process.pid % 90 + 10)).toString().slice(-2).padStart(2, '0');
  const time = (Date.now() % 100000).toString().padStart(5, '0');
  const seq = (phoneCounter++ % 100).toString().padStart(2, '0');
  return `+91${prefix}${worker}${time}${seq}`;
};

test.describe('RapidFix Workflow: Mechanic Dispatch, Expiry & Reassignment', () => {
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

  test('Mechanic Lifecycle: Go Online -> Receive Dispatch -> Accept -> Navigate & Arrive', async ({ browser }) => {
    const mechPhone = generateUniquePhone('8');
    const testMechanic = await Mechanic.create({
      name: 'Santosh Naik (Certified Partner)',
      phone: mechPhone,
      email: `santosh_${Date.now()}@rapidfix.test`,
      role: 'mechanic',
      verificationStatus: 'approved',
      isVerified: true,
      isAvailable: true,
      isOnline: false,
      isOnDuty: false,
      skills: ['puncture_repair', 'battery_jumpstart', 'engine_repair'],
      location: { type: 'Point', coordinates: [74.4664, 15.7766] },
      currentLocation: { type: 'Point', coordinates: [74.4664, 15.7766] },
      trustScore: { overall: 4.9, count: 24 },
      shopName: 'Naik Auto Express',
    });
    trackedMechanicIds.add(testMechanic._id.toString());

    const mechToken = jwt.sign(
      { id: testMechanic._id.toString(), role: 'mechanic', phone: testMechanic.phone },
      jwtSecret,
      { expiresIn: '7d' }
    );

    const context = await browser.newContext({ viewport: { width: 480, height: 850 } });
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 15.7766, longitude: 74.4664 });

    const page = await context.newPage();
    await page.route('**/identitytoolkit.googleapis.com/**', (route) => route.abort());
    await page.route('**/www.google.com/recaptcha/**', (route) => route.abort());

    // Inject mechanic session
    await page.addInitScript(({ token, user }) => {
      localStorage.setItem('rapidfix_token', token);
      localStorage.setItem('token', token);
      localStorage.setItem('rapidfix_user', JSON.stringify(user));
      localStorage.setItem('rapidfix_role', 'mechanic');
    }, {
      token: mechToken,
      user: {
        _id: testMechanic._id.toString(),
        name: testMechanic.name,
        role: 'mechanic',
        phone: testMechanic.phone,
        verificationStatus: 'approved',
      },
    });

    // ── 1. Mechanic Dashboard & Duty Toggle ───────────────────────────────────
    await page.goto('http://127.0.0.1:8081/mechanic/dashboard');
    await expect(page).toHaveURL(/.*\/mechanic\/dashboard/);

    const dutySwitch = page.locator('button[role="switch"]');
    await expect(dutySwitch).toBeVisible({ timeout: 10000 });

    const [statusResponse] = await Promise.all([
      page.waitForResponse((res) => res.url().includes('/api/mechanics/status') && res.status() === 200),
      dutySwitch.click(),
    ]);
    expect(statusResponse.ok()).toBe(true);
    await expect(dutySwitch).toHaveAttribute('aria-checked', 'true', { timeout: 10000 });

    const onlineMech = await Mechanic.findById(testMechanic._id);
    expect(onlineMech.isOnline).toBe(true);

    // ── 2. Seed Customer Request & Trigger Dispatch ───────────────────────────
    const custPhone = generateUniquePhone('9');
    const customer = await User.create({
      name: 'Kavita Rao',
      phone: custPhone,
      email: `kavita_${Date.now()}@rapidfix.test`,
      role: 'user',
      isPhoneVerified: true,
    });
    trackedUserIds.add(customer._id.toString());

    const offerTimestamp = new Date();
    const serviceRequest = await ServiceRequest.create({
      userId: customer._id,
      userName: customer.name,
      contactNumber: customer.phone,
      issueType: 'puncture_repair',
      issueDescription: 'Puncture on rear left tyre',
      vehicleSnapshot: {
        make: 'Honda',
        model: 'City',
        registrationNumber: 'KA-22-MC-1122',
        vehicleCategory: 'car',
      },
      userLocation: {
        type: 'Point',
        coordinates: [74.4664, 15.7766],
        address: 'Club Road, Belagavi',
      },
      status: 'pending',
      broadcastedTo: [testMechanic._id],
      assignedAt: offerTimestamp,
      assignedMechanics: [
        {
          mechanicId: testMechanic._id,
          assignedAt: offerTimestamp,
        },
      ],
      arrivalOtp: '7744',
      fare: {
        baseFare: 300,
        finalFare: 300,
        paymentStatus: 'pending',
        fareBreakdown: { laborCharge: 300, totalFare: 300 },
      },
      requestedAt: new Date(),
    });
    trackedRequestIds.add(serviceRequest._id.toString());

    // ── 3. Dispatch Alert Modal & Acceptance ──────────────────────────────────
    await page.goto(`http://127.0.0.1:8081/mechanic/alert/${serviceRequest._id}`);
    const acceptJobBtn = page.getByRole('button', { name: /Accept Dispatch & Start Route|Accept Job & Start Navigation/i });
    await expect(acceptJobBtn).toBeVisible({ timeout: 15000 });
    await acceptJobBtn.click();

    await page.waitForURL(`**/mechanic/nav/${serviceRequest._id}`, { timeout: 15000 });
    expect(page.url()).toContain(`/mechanic/nav/${serviceRequest._id}`);

    const acceptedRequest = await ServiceRequest.findById(serviceRequest._id);
    expect(acceptedRequest.status).toBe('accepted');
    expect(acceptedRequest.mechanicId.toString()).toBe(testMechanic._id.toString());

    // ── 4. Navigation HUD & Arrival Milestone ─────────────────────────────────
    const arrivedBtn = page.locator('button').filter({ hasText: /I Have Arrived at Location/i }).first();
    await expect(arrivedBtn).toBeVisible({ timeout: 12000 });
    await arrivedBtn.click();

    const confirmArrivedBtn = page.getByRole('button', { name: /Yes, I Have Arrived/i });
    if (await confirmArrivedBtn.isVisible({ timeout: 2500 }).catch(() => false)) {
      await confirmArrivedBtn.click();
    }

    await expect(page.locator('text=Customer Arrival PIN Handshake')).toBeVisible({ timeout: 12000 });
    const arrivedRequest = await ServiceRequest.findById(serviceRequest._id);
    expect(arrivedRequest.status).toBe('arrived');

    await context.close();
  });

  test('Dispatch Expiry: Rejects acceptance exceeding 125 seconds with HTTP 410 Gone', async ({ page }) => {
    const mechPhone = generateUniquePhone('8');
    const mechanic = await Mechanic.create({
      name: 'Ganesh Shinde',
      phone: mechPhone,
      email: `ganesh_${Date.now()}@rapidfix.test`,
      role: 'mechanic',
      verificationStatus: 'approved',
      isVerified: true,
      isOnline: true,
      isOnDuty: false,
    });
    trackedMechanicIds.add(mechanic._id.toString());

    const mechToken = jwt.sign(
      { id: mechanic._id.toString(), role: 'mechanic', phone: mechanic.phone },
      jwtSecret,
      { expiresIn: '1h' }
    );

    const custPhone = generateUniquePhone('9');
    const customer = await User.create({
      name: 'Anita Desai',
      phone: custPhone,
      email: `anita_${Date.now()}@rapidfix.test`,
      role: 'user',
    });
    trackedUserIds.add(customer._id.toString());

    // Set authoritative assignment timestamp to 130 seconds ago (expired)
    const expiredTimestamp = new Date(Date.now() - 130000);
    const expiredRequest = await ServiceRequest.create({
      userId: customer._id,
      userName: customer.name,
      contactNumber: customer.phone,
      issueType: 'battery_jumpstart',
      userLocation: {
        type: 'Point',
        coordinates: [74.4664, 15.7766],
        address: 'Camp, Belagavi',
      },
      status: 'pending',
      broadcastedTo: [mechanic._id],
      assignedAt: expiredTimestamp,
      assignedMechanics: [
        {
          mechanicId: mechanic._id,
          assignedAt: expiredTimestamp,
        },
      ],
      requestedAt: new Date(Date.now() - 150000),
    });
    trackedRequestIds.add(expiredRequest._id.toString());

    // Attempt acceptance via backend API
    const res = await page.request.patch(`http://127.0.0.1:5001/api/requests/${expiredRequest._id}/accept`, {
      headers: { Authorization: `Bearer ${mechToken}` },
    });

    expect(res.status()).toBe(410);
    const data = await res.json();
    expect(data.success).toBe(false);
    expect(data.message).toContain('expired');
  });

  test('Decline & Reassignment: Declined partner cannot accept stale job (HTTP 403) and next partner gets fresh offer', async ({ page }) => {
    // Mechanic A
    const mechAPhone = generateUniquePhone('8');
    const mechA = await Mechanic.create({
      name: 'Partner A (Declining)',
      phone: mechAPhone,
      email: `partner_a_${Date.now()}@rapidfix.test`,
      role: 'mechanic',
      verificationStatus: 'approved',
      isVerified: true,
      isOnline: true,
      isOnDuty: false,
      location: { type: 'Point', coordinates: [74.4664, 15.7766] },
    });
    trackedMechanicIds.add(mechA._id.toString());

    // Mechanic B
    const mechBPhone = generateUniquePhone('7');
    const mechB = await Mechanic.create({
      name: 'Partner B (Reassigned Target)',
      phone: mechBPhone,
      email: `partner_b_${Date.now()}@rapidfix.test`,
      role: 'mechanic',
      verificationStatus: 'approved',
      isVerified: true,
      isOnline: true,
      isOnDuty: false,
      location: { type: 'Point', coordinates: [74.4670, 15.7770] },
    });
    trackedMechanicIds.add(mechB._id.toString());

    const tokenA = jwt.sign({ id: mechA._id.toString(), role: 'mechanic', phone: mechA.phone }, jwtSecret, { expiresIn: '1h' });
    const tokenB = jwt.sign({ id: mechB._id.toString(), role: 'mechanic', phone: mechB.phone }, jwtSecret, { expiresIn: '1h' });

    const custPhone = generateUniquePhone('9');
    const customer = await User.create({
      name: 'Vijay Kumar',
      phone: custPhone,
      email: `vijay_${Date.now()}@rapidfix.test`,
      role: 'user',
    });
    trackedUserIds.add(customer._id.toString());

    const initialAssignedAt = new Date();
    const serviceRequest = await ServiceRequest.create({
      userId: customer._id,
      userName: customer.name,
      contactNumber: customer.phone,
      issueType: 'puncture_repair',
      status: 'pending',
      userLocation: { type: 'Point', coordinates: [74.4664, 15.7766] },
      broadcastedTo: [mechA._id],
      assignedAt: initialAssignedAt,
      assignedMechanics: [
        { mechanicId: mechA._id, assignedAt: initialAssignedAt },
      ],
      requestedAt: new Date(),
    });
    trackedRequestIds.add(serviceRequest._id.toString());

    // Partner A declines the request
    const declineRes = await page.request.post(`http://127.0.0.1:5001/api/requests/${serviceRequest._id}/decline`, {
      headers: { Authorization: `Bearer ${tokenA}` },
      data: { reason: 'Busy on another personal emergency' },
    });
    expect(declineRes.status()).toBe(200);

    // Verify rejection is recorded in rejectedBy
    const postDeclineReq = await ServiceRequest.findById(serviceRequest._id);
    expect(postDeclineReq.rejectedBy.some((r) => String(r.mechanicId) === String(mechA._id))).toBe(true);

    // Partner A attempts to accept after decline -> HTTP 403 Forbidden
    const staleAcceptRes = await page.request.patch(`http://127.0.0.1:5001/api/requests/${serviceRequest._id}/accept`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    expect(staleAcceptRes.status()).toBe(403);
    const staleData = await staleAcceptRes.json();
    expect(staleData.message).toContain('declined or timed out');

    // Partner B receives fresh offer and accepts successfully
    const reassignedAt = new Date();
    postDeclineReq.broadcastedTo.push(mechB._id);
    postDeclineReq.assignedAt = reassignedAt;
    postDeclineReq.assignedMechanics.push({ mechanicId: mechB._id, assignedAt: reassignedAt });
    await postDeclineReq.save();

    const acceptBRes = await page.request.patch(`http://127.0.0.1:5001/api/requests/${serviceRequest._id}/accept`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    expect(acceptBRes.status()).toBe(200);

    const finalReq = await ServiceRequest.findById(serviceRequest._id);
    expect(finalReq.status).toBe('accepted');
    expect(String(finalReq.mechanicId)).toBe(String(mechB._id));
  });
});
