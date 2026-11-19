/**
 * ============================================================================
 * FILE: server/tests/securityHardening.test.js
 * ============================================================================
 *
 * Dedicated Security Hardening & IDOR Authorization Test Suite for RapidFix.
 * Exercises authentic Express routes, controllers, and Mongoose document lifecycles
 * via Supertest against the isolated test database 'rapidfix_test_integration'.
 *
 * SAFETY & ISOLATION GUARANTEES:
 * 1. Strictly bound to 'rapidfix_test_integration'.
 * 2. Never calls dropDatabase() on any connection.
 * 3. Exact-ID tracking: records every created document's _id in memory and cleans
 *    up strictly those exact IDs in afterAll().
 * 4. Zero broad regex deletions based on phone numbers, descriptions, or roles.
 * ============================================================================
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

// Mock external Firebase Admin SDK before loading server.js
jest.mock('../config/firebase-admin', () => ({
  auth: {
    verifyIdToken: jest.fn(),
  },
  messaging: {
    send: jest.fn().mockResolvedValue('mock-fcm-message-id'),
  },
}));

const { app } = require('../server');
const User = require('../models/User');
const Mechanic = require('../models/Mechanic');
const ServiceRequest = require('../models/ServiceRequest');
const { authLimiter } = require('../middleware/rateLimitMiddleware');

const TEST_DB_NAME = 'rapidfix_test_integration';
const JWT_SECRET = process.env.JWT_SECRET || 'rapidfix_jwt_secret_dev_key_2026';

describe('RapidFix Day 51: Security Hardening & Rate Limiting Test Suite', () => {
  jest.setTimeout(25000);

  // In-memory exact-ID tracking registry for surgical teardown
  const trackedIds = {
    users: new Set(),
    mechanics: new Set(),
    serviceRequests: new Set(),
  };

  // Personas
  let customerOwner;
  let customerOwnerToken;
  let customerUnrelated;
  let customerUnrelatedToken;
  let assignedMechanic;
  let assignedMechanicToken;
  let unassignedMechanic;
  let unassignedMechanicToken;
  let adminUser;
  let adminToken;

  let phoneCounter = 2000;
  const generateTrackedPhone = (prefix = '9') => {
    const worker = (process.env.JEST_WORKER_ID || (process.pid % 90 + 10)).toString().slice(-2).padStart(2, '0');
    const time = (Date.now() % 100000).toString().padStart(5, '0');
    const seq = (phoneCounter++ % 100).toString().padStart(2, '0');
    return `+91${prefix}${worker}${time}${seq}`;
  };

  // Helpers to create and record tracked fixtures
  const createTrackedUser = async (data) => {
    const doc = await User.create({
      ...data,
      phone: generateTrackedPhone('9'),
    });
    trackedIds.users.add(doc._id);
    return doc;
  };

  const createTrackedMechanic = async (data) => {
    const doc = await Mechanic.create({
      ...data,
      phone: generateTrackedPhone('8'),
    });
    trackedIds.mechanics.add(doc._id);
    return doc;
  };

  const createTrackedRequest = async (data) => {
    const doc = await ServiceRequest.create(data);
    trackedIds.serviceRequests.add(doc._id);
    return doc;
  };

  beforeAll(async () => {
    // 1. Connect to isolated integration test database
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI, { dbName: TEST_DB_NAME });
    }

    // 2. Strict Database Isolation Guards
    expect(mongoose.connection.name).toBe(TEST_DB_NAME);
    expect(mongoose.connection.name).not.toBe('rapidfix');

    // 3. Seed Personas
    customerOwner = await createTrackedUser({
      name: 'Owner Customer Alice',
      role: 'user',
      isPhoneVerified: true,
    });
    customerOwnerToken = jwt.sign(
      { id: customerOwner._id.toString(), role: 'user', phone: customerOwner.phone },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    customerUnrelated = await createTrackedUser({
      name: 'Unrelated Customer Bob',
      role: 'user',
      isPhoneVerified: true,
    });
    customerUnrelatedToken = jwt.sign(
      { id: customerUnrelated._id.toString(), role: 'user', phone: customerUnrelated.phone },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    assignedMechanic = await createTrackedMechanic({
      name: 'Assigned Mechanic Partner Dave',
      role: 'mechanic',
      isVerified: true,
      verificationStatus: 'approved',
      isOnline: true,
      isOnDuty: true,
      skills: ['puncture_repair', 'battery_jumpstart'],
      currentLocation: { type: 'Point', coordinates: [77.5946, 12.9716] },
    });
    assignedMechanicToken = jwt.sign(
      { id: assignedMechanic._id.toString(), role: 'mechanic', phone: assignedMechanic.phone },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    unassignedMechanic = await createTrackedMechanic({
      name: 'Unassigned Mechanic Partner Eve',
      role: 'mechanic',
      isVerified: true,
      verificationStatus: 'approved',
      isOnline: true,
      isOnDuty: false,
      skills: ['puncture_repair'],
      currentLocation: { type: 'Point', coordinates: [77.6000, 12.9800] },
    });
    unassignedMechanicToken = jwt.sign(
      { id: unassignedMechanic._id.toString(), role: 'mechanic', phone: unassignedMechanic.phone },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    adminUser = await createTrackedUser({
      name: 'Admin Supervisor Carol',
      role: 'admin',
      email: `admin_${Date.now()}@rapidfix.test`,
      isPhoneVerified: true,
    });
    adminToken = jwt.sign(
      { id: adminUser._id.toString(), role: 'admin', phone: adminUser.phone },
      JWT_SECRET,
      { expiresIn: '1h' }
    );
  });

  afterAll(async () => {
    // Surgical cleanup: delete strictly and only the documents created during this run
    try {
      if (trackedIds.serviceRequests.size > 0) {
        await ServiceRequest.deleteMany({ _id: { $in: Array.from(trackedIds.serviceRequests) } });
      }
      if (trackedIds.mechanics.size > 0) {
        await Mechanic.deleteMany({ _id: { $in: Array.from(trackedIds.mechanics) } });
      }
      if (trackedIds.users.size > 0) {
        await User.deleteMany({ _id: { $in: Array.from(trackedIds.users) } });
      }
    } finally {
      if (mongoose.connection && mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
      }
    }
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST GROUP A: CUSTOMER PART APPROVAL / REJECTION (IDOR GUARD)
  // Endpoint: PATCH /api/requests/:id/parts/:partId/approval
  // ───────────────────────────────────────────────────────────────────────────
  describe('Test Group A: Customer Part Approval IDOR Defense', () => {
    let testRequestWithPart;
    let partId;

    beforeEach(async () => {
      testRequestWithPart = await createTrackedRequest({
        userId: customerOwner._id,
        mechanicId: assignedMechanic._id,
        issueType: 'puncture_repair',
        serviceTitle: 'Puncture Repair',
        status: 'in_progress',
        userLocation: { type: 'Point', coordinates: [77.5946, 12.9716], address: 'MG Road' },
        vehicleSnapshot: { vehicleType: 'car', vehicleCategory: 'car', vehicleNumber: 'KA-01-AB-1234' },
        fare: { estimatedFare: 350, finalFare: 350 },
        consumableParts: [
          {
            name: 'Heavy Duty Tubeless Valve',
            price: 150,
            status: 'pending',
            requestedAt: new Date(),
          },
        ],
      });
      partId = testRequestWithPart.consumableParts[0]._id.toString();
    });

    test('A.1: Booking-owning customer can successfully approve proposed part (200 OK)', async () => {
      const res = await request(app)
        .patch(`/api/requests/${testRequestWithPart._id}/parts/${partId}/approval`)
        .set('Authorization', `Bearer ${customerOwnerToken}`)
        .send({ approved: true });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const approvedPart = res.body.parts.find((p) => (p._id || p.id).toString() === partId);
      expect(approvedPart).toBeDefined();
      expect(approvedPart.status).toBe('approved');

      // Verify DB persistence
      const updatedReq = await ServiceRequest.findById(testRequestWithPart._id);
      expect(updatedReq.consumableParts.id(partId).status).toBe('approved');
    });

    test('A.2: Booking-owning customer can successfully decline proposed part (200 OK)', async () => {
      const res = await request(app)
        .patch(`/api/requests/${testRequestWithPart._id}/parts/${partId}/approval`)
        .set('Authorization', `Bearer ${customerOwnerToken}`)
        .send({ approved: false });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const rejectedPart = res.body.parts.find((p) => (p._id || p.id).toString() === partId);
      expect(rejectedPart).toBeDefined();
      expect(rejectedPart.status).toBe('rejected');

      const updatedReq = await ServiceRequest.findById(testRequestWithPart._id);
      expect(updatedReq.consumableParts.id(partId).status).toBe('rejected');
    });

    test('A.3: Unrelated customer receives 403 Forbidden when attempting to approve part', async () => {
      const res = await request(app)
        .patch(`/api/requests/${testRequestWithPart._id}/parts/${partId}/approval`)
        .set('Authorization', `Bearer ${customerUnrelatedToken}`)
        .send({ approved: true });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/only the booking-owning customer/i);

      // Verify DB remains untouched
      const updatedReq = await ServiceRequest.findById(testRequestWithPart._id);
      expect(updatedReq.consumableParts.id(partId).status).toBe('pending');
    });

    test('A.4: Assigned mechanic receives 403 Forbidden when attempting to approve own part quote', async () => {
      const res = await request(app)
        .patch(`/api/requests/${testRequestWithPart._id}/parts/${partId}/approval`)
        .set('Authorization', `Bearer ${assignedMechanicToken}`)
        .send({ approved: true });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/only the booking-owning customer/i);
    });

    test('A.5: Unassigned mechanic receives 403 Forbidden when attempting to approve part', async () => {
      const res = await request(app)
        .patch(`/api/requests/${testRequestWithPart._id}/parts/${partId}/approval`)
        .set('Authorization', `Bearer ${unassignedMechanicToken}`)
        .send({ approved: true });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    test('A.6: Admin receives 403 Forbidden when attempting to approve customer part (Customer Consent Exclusivity)', async () => {
      const res = await request(app)
        .patch(`/api/requests/${testRequestWithPart._id}/parts/${partId}/approval`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ approved: true });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    test('A.7: Unauthenticated caller receives 401 Unauthorized via protect middleware', async () => {
      const res = await request(app)
        .patch(`/api/requests/${testRequestWithPart._id}/parts/${partId}/approval`)
        .send({ approved: true });

      expect(res.status).toBe(401);
    });

    test('A.8: Reject approval attempt on terminal completed request (400 Bad Request)', async () => {
      testRequestWithPart.status = 'completed';
      await testRequestWithPart.save();

      const res = await request(app)
        .patch(`/api/requests/${testRequestWithPart._id}/parts/${partId}/approval`)
        .set('Authorization', `Bearer ${customerOwnerToken}`)
        .send({ approved: true });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/terminal status/i);
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST GROUP B: MECHANIC CONSUMABLE PART ADDITION (IDOR GUARD)
  // Endpoint: POST /api/requests/:id/parts
  // ───────────────────────────────────────────────────────────────────────────
  describe('Test Group B: Mechanic Part Addition IDOR Defense', () => {
    let activeRequest;

    beforeEach(async () => {
      activeRequest = await createTrackedRequest({
        userId: customerOwner._id,
        mechanicId: assignedMechanic._id,
        issueType: 'battery_jumpstart',
        serviceTitle: 'Jumpstart Assistance',
        status: 'in_progress',
        userLocation: { type: 'Point', coordinates: [77.5946, 12.9716] },
        vehicleSnapshot: { vehicleType: 'car', vehicleCategory: 'car', vehicleNumber: 'KA-01-AB-1234' },
      });
    });

    test('B.1: Assigned mechanic can add valid consumable part during in_progress (200 OK)', async () => {
      const res = await request(app)
        .post(`/api/requests/${activeRequest._id}/parts`)
        .set('Authorization', `Bearer ${assignedMechanicToken}`)
        .send({ name: 'Distilled Battery Electrolyte', price: 120 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.createdPart.name).toBe('Distilled Battery Electrolyte');
      expect(res.body.createdPart.status).toBe('pending');

      const updatedReq = await ServiceRequest.findById(activeRequest._id);
      expect(updatedReq.consumableParts.length).toBe(1);
      expect(updatedReq.consumableParts[0].name).toBe('Distilled Battery Electrolyte');
    });

    test('B.2: Assigned mechanic can add valid consumable part during arrived status (200 OK)', async () => {
      activeRequest.status = 'arrived';
      await activeRequest.save();

      const res = await request(app)
        .post(`/api/requests/${activeRequest._id}/parts`)
        .set('Authorization', `Bearer ${assignedMechanicToken}`)
        .send({ name: 'Fuse 15A Replacement', price: 60 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    test('B.3: Unassigned mechanic receives 403 Forbidden when attempting to add parts to another repair', async () => {
      const res = await request(app)
        .post(`/api/requests/${activeRequest._id}/parts`)
        .set('Authorization', `Bearer ${unassignedMechanicToken}`)
        .send({ name: 'Unauthorized Spark Plug', price: 350 });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/only the assigned mechanic partner/i);

      const updatedReq = await ServiceRequest.findById(activeRequest._id);
      expect(updatedReq.consumableParts.length).toBe(0);
    });

    test('B.4: Customer receives 403 Forbidden when attempting to add parts (Technician Exclusivity)', async () => {
      const res = await request(app)
        .post(`/api/requests/${activeRequest._id}/parts`)
        .set('Authorization', `Bearer ${customerOwnerToken}`)
        .send({ name: 'Customer Self-Quoted Oil', price: 500 });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/only the assigned mechanic partner/i);
    });

    test('B.5: Admin receives 403 Forbidden when attempting to add parts (Physical On-Site Exclusivity)', async () => {
      const res = await request(app)
        .post(`/api/requests/${activeRequest._id}/parts`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Admin Remote Part', price: 100 });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    test('B.6: Unauthenticated caller receives 401 Unauthorized', async () => {
      const res = await request(app)
        .post(`/api/requests/${activeRequest._id}/parts`)
        .send({ name: 'Anonymous Part', price: 200 });

      expect(res.status).toBe(401);
    });

    test('B.7: Null mechanic assignment fails closed and authorizes no one (403 Forbidden)', async () => {
      const pendingRequest = await createTrackedRequest({
        userId: customerOwner._id,
        mechanicId: null,
        issueType: 'towing',
        status: 'pending',
        userLocation: { type: 'Point', coordinates: [77.5946, 12.9716] },
        vehicleSnapshot: { vehicleType: 'car', vehicleCategory: 'car', vehicleNumber: 'KA-01-AB-1234' },
      });

      const res = await request(app)
        .post(`/api/requests/${pendingRequest._id}/parts`)
        .set('Authorization', `Bearer ${assignedMechanicToken}`)
        .send({ name: 'Tow Hook Strap', price: 250 });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/only the assigned mechanic partner/i);
    });

    test('B.8: Disallowed request status returns 400 Bad Request', async () => {
      activeRequest.status = 'en_route';
      await activeRequest.save();

      const res = await request(app)
        .post(`/api/requests/${activeRequest._id}/parts`)
        .set('Authorization', `Bearer ${assignedMechanicToken}`)
        .send({ name: 'Engine Oil', price: 400 });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/repair is active or arrived on spot/i);
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST GROUP C: REQUEST CANCELLATION (IDOR GUARD)
  // Endpoint: PATCH /api/requests/:id/status (with status: 'cancelled')
  // ───────────────────────────────────────────────────────────────────────────
  describe('Test Group C: Request Cancellation IDOR Defense', () => {
    let cancelableRequest;
    let cancelMechanic;
    let cancelMechanicToken;

    beforeEach(async () => {
      cancelMechanic = await createTrackedMechanic({
        name: 'Assigned Cancel Mechanic',
        role: 'mechanic',
        isVerified: true,
        verificationStatus: 'approved',
        isOnline: true,
        isOnDuty: true,
        skills: ['puncture_repair'],
        currentLocation: { type: 'Point', coordinates: [77.5946, 12.9716] },
      });
      cancelMechanicToken = jwt.sign(
        { id: cancelMechanic._id.toString(), role: 'mechanic', phone: cancelMechanic.phone },
        JWT_SECRET,
        { expiresIn: '1h' }
      );

      cancelableRequest = await createTrackedRequest({
        userId: customerOwner._id,
        mechanicId: cancelMechanic._id,
        issueType: 'puncture_repair',
        serviceTitle: 'Puncture Help',
        status: 'en_route',
        userLocation: { type: 'Point', coordinates: [77.5946, 12.9716] },
        vehicleSnapshot: { vehicleType: 'car', vehicleCategory: 'car', vehicleNumber: 'KA-01-AB-1234' },
      });

      // Put mechanic on active duty for this specific request
      cancelMechanic.activeJobId = cancelableRequest._id;
      await cancelMechanic.save();
    });

    test('C.1: Booking-owning customer can cancel their own service request (200 OK)', async () => {
      const res = await request(app)
        .patch(`/api/requests/${cancelableRequest._id}/status`)
        .set('Authorization', `Bearer ${customerOwnerToken}`)
        .send({ status: 'cancelled', cancellationReason: 'Found spare tyre in boot' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const updated = await ServiceRequest.findById(cancelableRequest._id);
      expect(updated.status).toBe('cancelled');
      expect(updated.cancelledBy).toBe('user');
      expect(updated.cancellationReason).toBe('Found spare tyre in boot');

      // Verify assigned mechanic duty lock is released
      const mech = await Mechanic.findById(cancelMechanic._id);
      expect(mech.isOnDuty).toBe(false);
      expect(mech.activeJobId).toBeNull();
    });

    test('C.2: Assigned mechanic partner can cancel their assigned service request (200 OK)', async () => {
      const res = await request(app)
        .patch(`/api/requests/${cancelableRequest._id}/status`)
        .set('Authorization', `Bearer ${cancelMechanicToken}`)
        .send({ status: 'cancelled', cancellationReason: 'Customer unreachable at spot' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const updated = await ServiceRequest.findById(cancelableRequest._id);
      expect(updated.status).toBe('cancelled');
      expect(updated.cancelledBy).toBe('mechanic');
      expect(updated.cancellationReason).toBe('Customer unreachable at spot');

      // Duty lock released
      const mech = await Mechanic.findById(cancelMechanic._id);
      expect(mech.isOnDuty).toBe(false);
      expect(mech.activeJobId).toBeNull();
    });

    test('C.3: Unrelated customer receives 403 Forbidden when attempting to cancel another customer booking', async () => {
      const res = await request(app)
        .patch(`/api/requests/${cancelableRequest._id}/status`)
        .set('Authorization', `Bearer ${customerUnrelatedToken}`)
        .send({ status: 'cancelled', cancellationReason: 'Malicious cancellation attempt' });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/only the booking-owning customer or the assigned mechanic/i);

      // Verify request status is preserved
      const updated = await ServiceRequest.findById(cancelableRequest._id);
      expect(updated.status).toBe('en_route');
    });

    test('C.4: Unassigned mechanic receives 403 Forbidden when attempting to cancel another mechanic job', async () => {
      const res = await request(app)
        .patch(`/api/requests/${cancelableRequest._id}/status`)
        .set('Authorization', `Bearer ${unassignedMechanicToken}`)
        .send({ status: 'cancelled' });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);

      const updated = await ServiceRequest.findById(cancelableRequest._id);
      expect(updated.status).toBe('en_route');
    });

    test('C.5: Admin receives 403 Forbidden when attempting to cancel through participant handler', async () => {
      const res = await request(app)
        .patch(`/api/requests/${cancelableRequest._id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'cancelled' });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/only the booking-owning customer or the assigned mechanic/i);
    });

    test('C.6: Unassigned mechanic cannot cancel a pending request with null mechanicId (403 Forbidden)', async () => {
      const pendingRequest = await createTrackedRequest({
        userId: customerOwner._id,
        mechanicId: null,
        issueType: 'puncture_repair',
        status: 'pending',
        userLocation: { type: 'Point', coordinates: [77.5946, 12.9716] },
        vehicleSnapshot: { vehicleType: 'car', vehicleCategory: 'car', vehicleNumber: 'KA-01-AB-1234' },
      });

      const res = await request(app)
        .patch(`/api/requests/${pendingRequest._id}/status`)
        .set('Authorization', `Bearer ${unassignedMechanicToken}`)
        .send({ status: 'cancelled' });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);

      const updated = await ServiceRequest.findById(pendingRequest._id);
      expect(updated.status).toBe('pending');
    });

    test('C.7: Unauthenticated caller receives 401 Unauthorized', async () => {
      const res = await request(app)
        .patch(`/api/requests/${cancelableRequest._id}/status`)
        .send({ status: 'cancelled' });

      expect(res.status).toBe(401);
    });
  });

  // Helper to reliably reset in-memory rate-limit counters across IPv4 and IPv6 keys
  const resetAuthLimiterKeys = () => {
    if (authLimiter && typeof authLimiter.resetKey === 'function') {
      authLimiter.resetKey('127.0.0.1');
      authLimiter.resetKey('::ffff:127.0.0.1');
      authLimiter.resetKey('::1');
    }
  };

  // ───────────────────────────────────────────────────────────────────────────
  // TEST GROUP D: LOGIN RATE LIMITING POLICY ENFORCEMENT
  // Applies strictly and exclusively to the 3 approved login endpoints:
  // 1. POST /api/auth/admin-login
  // 2. POST /api/auth/verify-token
  // 3. POST /api/auth/verify-otp
  // ───────────────────────────────────────────────────────────────────────────
  describe('Test Group D: Login Rate Limiting Policy Enforcement', () => {
    let originalNodeEnv;

    beforeEach(() => {
      originalNodeEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      resetAuthLimiterKeys();
    });

    afterEach(() => {
      resetAuthLimiterKeys();
      process.env.NODE_ENV = originalNodeEnv;
    });

    test('D.1: POST /api/auth/admin-login enforces threshold (30 requests allowed, 31st returns 429), resetKey restores normal response', async () => {
      // 1. First 30 requests proceed normally through the rate limiter without 429
      for (let i = 0; i < 30; i++) {
        const res = await request(app)
          .post('/api/auth/admin-login')
          .send({ email: 'nonexistent_admin@rapidfix.test', password: 'InvalidPassword123!' });
        expect(res.status).not.toBe(429);
        expect(res.status).toBe(401);
      }

      // 2. 31st request exceeds threshold: rejected with 429 Too Many Requests
      const resExceeded = await request(app)
        .post('/api/auth/admin-login')
        .send({ email: 'nonexistent_admin@rapidfix.test', password: 'InvalidPassword123!' });
      expect(resExceeded.status).toBe(429);
      expect(resExceeded.body.success).toBe(false);
      expect(resExceeded.body.message).toMatch(/too many authentication attempts/i);

      // 3. Reset rate-limit counter using authLimiter.resetKey()
      resetAuthLimiterKeys();

      // 4. Subsequent request immediately accepted without 429
      const resAfterReset = await request(app)
        .post('/api/auth/admin-login')
        .send({ email: 'nonexistent_admin@rapidfix.test', password: 'InvalidPassword123!' });
      expect(resAfterReset.status).not.toBe(429);
      expect(resAfterReset.status).toBe(401);
    });

    test('D.2: POST /api/auth/verify-token enforces threshold (30 requests allowed, 31st returns 429), resetKey restores normal response', async () => {
      for (let i = 0; i < 30; i++) {
        const res = await request(app)
          .post('/api/auth/verify-token')
          .send({ firebaseToken: 'invalid_token_sample', role: 'user', phone: '+919876543210' });
        expect(res.status).not.toBe(429);
      }

      const resExceeded = await request(app)
        .post('/api/auth/verify-token')
        .send({ firebaseToken: 'invalid_token_sample', role: 'user', phone: '+919876543210' });
      expect(resExceeded.status).toBe(429);
      expect(resExceeded.body.success).toBe(false);
      expect(resExceeded.body.message).toMatch(/too many authentication attempts/i);

      resetAuthLimiterKeys();

      const resAfterReset = await request(app)
        .post('/api/auth/verify-token')
        .send({ firebaseToken: 'invalid_token_sample', role: 'user', phone: '+919876543210' });
      expect(resAfterReset.status).not.toBe(429);
    });

    test('D.3: POST /api/auth/verify-otp enforces threshold (30 requests allowed, 31st returns 429), resetKey restores normal response', async () => {
      for (let i = 0; i < 30; i++) {
        const res = await request(app)
          .post('/api/auth/verify-otp')
          .send({ firebaseToken: 'invalid_token_sample', role: 'user', phone: '+919876543210' });
        expect(res.status).not.toBe(429);
      }

      const resExceeded = await request(app)
        .post('/api/auth/verify-otp')
        .send({ firebaseToken: 'invalid_token_sample', role: 'user', phone: '+919876543210' });
      expect(resExceeded.status).toBe(429);
      expect(resExceeded.body.success).toBe(false);
      expect(resExceeded.body.message).toMatch(/too many authentication attempts/i);

      resetAuthLimiterKeys();

      const resAfterReset = await request(app)
        .post('/api/auth/verify-otp')
        .send({ firebaseToken: 'invalid_token_sample', role: 'user', phone: '+919876543210' });
      expect(resAfterReset.status).not.toBe(429);
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST GROUP E: NON-LOGIN ENDPOINTS ARE UNTHROTTLED
  // Verifies that express-rate-limit is NOT applied to any non-login endpoint.
  // Sends 35 rapid requests (exceeding the 30-request threshold) to each representative API.
  // None must ever return HTTP 429.
  // ───────────────────────────────────────────────────────────────────────────
  describe('Test Group E: Non-Login Endpoints Are Unthrottled (Zero 429 Responses)', () => {
    jest.setTimeout(60000);
    let originalNodeEnv;

    beforeEach(() => {
      originalNodeEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      resetAuthLimiterKeys();
    });

    afterEach(() => {
      resetAuthLimiterKeys();
      process.env.NODE_ENV = originalNodeEnv;
    });

    test('E.1: GET /api/emergency/contacts remains unthrottled across 35 rapid requests', async () => {
      for (let i = 0; i < 35; i++) {
        const res = await request(app).get('/api/emergency/contacts');
        expect(res.status).not.toBe(429);
        expect(res.status).toBe(200);
      }
    });

    test('E.2: POST /api/requests remains unthrottled across 35 rapid requests (requestLimiter removed)', async () => {
      for (let i = 0; i < 35; i++) {
        const res = await request(app)
          .post('/api/requests')
          .set('Authorization', `Bearer ${customerOwnerToken}`)
          .send({}); // Empty body to trigger normal 400 validation error, not 429 rate limit
        expect(res.status).not.toBe(429);
        expect(res.status).toBe(400);
      }
    });

    test('E.3: GET /api/health remains unthrottled across 35 rapid requests', async () => {
      for (let i = 0; i < 35; i++) {
        const res = await request(app).get('/api/health');
        expect(res.status).not.toBe(429);
        expect(res.status).toBe(200);
      }
    });

    test('E.4: PATCH /api/mechanics/status remains unthrottled across 35 rapid requests', async () => {
      for (let i = 0; i < 35; i++) {
        const res = await request(app)
          .patch('/api/mechanics/status')
          .set('Authorization', `Bearer ${assignedMechanicToken}`)
          .send({ isOnline: true });
        expect(res.status).not.toBe(429);
      }
    });

    test('E.5: PATCH /api/requests/:id/status remains unthrottled across 35 rapid requests (statusLimiter removed)', async () => {
      const dummyId = new mongoose.Types.ObjectId();
      for (let i = 0; i < 35; i++) {
        const res = await request(app)
          .patch(`/api/requests/${dummyId}/status`)
          .set('Authorization', `Bearer ${assignedMechanicToken}`)
          .send({ status: 'en_route' });
        expect(res.status).not.toBe(429);
      }
    });

    test('E.6: PATCH /api/requests/:id/confirm-payment remains unthrottled across 35 rapid requests (statusLimiter removed)', async () => {
      const dummyId = new mongoose.Types.ObjectId();
      for (let i = 0; i < 35; i++) {
        const res = await request(app)
          .patch(`/api/requests/${dummyId}/confirm-payment`)
          .set('Authorization', `Bearer ${customerOwnerToken}`)
          .send({ paymentMode: 'cash' });
        expect(res.status).not.toBe(429);
      }
    });

    test('E.7: GET /api/admin/analytics remains unthrottled across 35 rapid requests', async () => {
      for (let i = 0; i < 35; i++) {
        const res = await request(app)
          .get('/api/admin/analytics')
          .set('Authorization', `Bearer ${adminToken}`);
        expect(res.status).not.toBe(429);
        expect(res.status).toBe(200);
      }
    }, 35000);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST GROUP F: GLOBAL API LIMITER ELIMINATION VERIFICATION
  // Inspects the Express app middleware router stack to confirm that apiLimiter
  // has been completely removed from app.use('/api', ...).
  // ───────────────────────────────────────────────────────────────────────────
  describe('Test Group F: Global API Limiter Elimination Verification', () => {
    test('F.1: Express router stack confirms absence of any global /api rate limiter', () => {
      const layers = app._router ? app._router.stack : (app.router ? app.router.stack : []);
      expect(layers.length).toBeGreaterThan(0);

      // Verify no top-level middleware layer matches '/api' with name 'rateLimit'
      const globalRateLimiter = layers.find(
        (layer) => layer.name === 'rateLimit' && layer.regexp && layer.regexp.test('/api/emergency/contacts')
      );
      expect(globalRateLimiter).toBeUndefined();
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST GROUP G: ADMIN SEARCH INPUT VALIDATION & REGEX HARDENING
  // Tests regex escaping, input length bounds (<=100 chars), non-string rejection,
  // and RBAC protection across all three admin search endpoints:
  // 1. GET /api/admin/mechanics/pending
  // 2. GET /api/admin/dispatches
  // 3. GET /api/admin/mechanics
  // ───────────────────────────────────────────────────────────────────────────
  describe('Test Group G: Admin Search Input Validation & Regex Hardening', () => {
    jest.setTimeout(60000);
    let pendingSearchMech;
    let approvedSearchMech;
    let searchDispatch;

    beforeAll(async () => {
      // Seed dedicated fixtures containing regex metacharacters
      pendingSearchMech = await createTrackedMechanic({
        name: 'Metacharacter (C++) Mechanic',
        shopName: 'Speedy [Auto] Repair',
        workshopName: 'Precision (Brakes) Hub',
        verificationStatus: 'pending',
        isVerified: false,
        skills: ['engine_repair'],
      });

      approvedSearchMech = await createTrackedMechanic({
        name: 'Verified [Plus+] Workshop',
        shopName: 'City Express Workshop',
        workshopName: 'Apex [Precision] Center',
        ownVehicleNumber: 'KA-05-MM-9999',
        ownVehicleModel: 'Swift (ZXi+)',
        verificationStatus: 'approved',
        isVerified: true,
        skills: ['puncture_repair'],
      });

      searchDispatch = await createTrackedRequest({
        userId: customerOwner._id,
        mechanicId: approvedSearchMech._id,
        issueType: 'battery_jumpstart',
        serviceTitle: 'Jumpstart Assistance',
        status: 'pending',
        vehicleSnapshot: {
          registrationNo: 'KA-01-XX-7777',
          model: 'i20 (Sportz+)',
          make: 'Hyundai',
          vehicleCategory: 'car',
        },
        userLocation: { type: 'Point', coordinates: [77.5946, 12.9716], address: 'Plot #12, 100ft Road (Near Metro)' },
        issueDescription: 'Battery dead [Critical+] breakdown',
      });
    });

    // ── G.A: Normal Search ────────────────────────────────────────────────────
    test('G.1: GET /api/admin/mechanics/pending returns matching pending mechanic on normal search', async () => {
      const res = await request(app)
        .get('/api/admin/mechanics/pending')
        .query({ search: 'Speedy' })
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const match = res.body.mechanics.find((m) => m._id.toString() === pendingSearchMech._id.toString());
      expect(match).toBeDefined();
    });

    test('G.2: GET /api/admin/mechanics returns matching mechanic on case-insensitive vehicle model search', async () => {
      const res = await request(app)
        .get('/api/admin/mechanics')
        .query({ search: 'swift' })
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const match = res.body.mechanics.find((m) => m._id.toString() === approvedSearchMech._id.toString());
      expect(match).toBeDefined();
    });

    test('G.3: GET /api/admin/dispatches returns matching request by registration number search', async () => {
      const res = await request(app)
        .get('/api/admin/dispatches')
        .query({ search: 'KA-01-XX' })
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const match = res.body.dispatches.find((r) => r._id.toString() === searchDispatch._id.toString());
      expect(match).toBeDefined();
    });

    // ── G.B: Regex Metacharacter Escaping ─────────────────────────────────────
    test('G.4: GET /api/admin/mechanics/pending matches literal [Auto] without regex error', async () => {
      const res = await request(app)
        .get('/api/admin/mechanics/pending')
        .query({ search: '[Auto]' })
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const match = res.body.mechanics.find((m) => m._id.toString() === pendingSearchMech._id.toString());
      expect(match).toBeDefined();
    });

    test('G.5: GET /api/admin/mechanics/pending matches literal (C++) without syntax error on unescaped +', async () => {
      const res = await request(app)
        .get('/api/admin/mechanics/pending')
        .query({ search: '(C++)' })
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const match = res.body.mechanics.find((m) => m._id.toString() === pendingSearchMech._id.toString());
      expect(match).toBeDefined();
    });

    test('G.6: GET /api/admin/mechanics matches literal (ZXi+) in vehicle model', async () => {
      const res = await request(app)
        .get('/api/admin/mechanics')
        .query({ search: '(ZXi+)' })
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const match = res.body.mechanics.find((m) => m._id.toString() === approvedSearchMech._id.toString());
      expect(match).toBeDefined();
    });

    test('G.7: GET /api/admin/mechanics matches literal [Plus+] in name', async () => {
      const res = await request(app)
        .get('/api/admin/mechanics')
        .query({ search: '[Plus+]' })
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const match = res.body.mechanics.find((m) => m._id.toString() === approvedSearchMech._id.toString());
      expect(match).toBeDefined();
    });

    test('G.8: GET /api/admin/dispatches matches literal [Critical+] in issue description', async () => {
      const res = await request(app)
        .get('/api/admin/dispatches')
        .query({ search: '[Critical+]' })
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const match = res.body.dispatches.find((r) => r._id.toString() === searchDispatch._id.toString());
      expect(match).toBeDefined();
    });

    test('G.9: Malformed regex metacharacters (?, *, +, [, (, |, ^, $, \\) never throw 500 error across all endpoints', async () => {
      const dangerousPatterns = ['[', '*', '+', '(', '?', '{', '|', '^', '$', '\\'];
      for (const pattern of dangerousPatterns) {
        const queryStr = encodeURIComponent(pattern);

        const resPending = await request(app)
          .get(`/api/admin/mechanics/pending?search=${queryStr}`)
          .set('Authorization', `Bearer ${adminToken}`);
        expect(resPending.status).toBe(200);

        const resMechanics = await request(app)
          .get(`/api/admin/mechanics?search=${queryStr}`)
          .set('Authorization', `Bearer ${adminToken}`);
        expect(resMechanics.status).toBe(200);

        const resDispatches = await request(app)
          .get(`/api/admin/dispatches?search=${queryStr}`)
          .set('Authorization', `Bearer ${adminToken}`);
        expect(resDispatches.status).toBe(200);
      }
    });

    // ── G.C: Search Length & Type Boundaries ──────────────────────────────────
    test('G.10: Omitted, empty, and whitespace-only search parameters preserve normal list (200 OK)', async () => {
      const variants = ['', '   '];
      for (const val of variants) {
        const queryStr = encodeURIComponent(val);
        const res = await request(app)
          .get(`/api/admin/mechanics?search=${queryStr}`)
          .set('Authorization', `Bearer ${adminToken}`);
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
      }
    });

    test('G.11: Exactly 100 characters search query is accepted across all three search endpoints (200 OK)', async () => {
      const exact100 = 'a'.repeat(100);

      const res1 = await request(app)
        .get(`/api/admin/mechanics/pending?search=${exact100}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res1.status).toBe(200);

      const res2 = await request(app)
        .get(`/api/admin/mechanics?search=${exact100}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res2.status).toBe(200);

      const res3 = await request(app)
        .get(`/api/admin/dispatches?search=${exact100}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res3.status).toBe(200);
    });

    test('G.12: 101 characters search query is rejected with HTTP 400 across all three endpoints', async () => {
      const over100 = 'a'.repeat(101);

      const res1 = await request(app)
        .get(`/api/admin/mechanics/pending?search=${over100}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res1.status).toBe(400);
      expect(res1.body.success).toBe(false);
      expect(res1.body.message).toBe('Search query cannot exceed 100 characters.');

      const res2 = await request(app)
        .get(`/api/admin/mechanics?search=${over100}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res2.status).toBe(400);
      expect(res2.body.message).toBe('Search query cannot exceed 100 characters.');

      const res3 = await request(app)
        .get(`/api/admin/dispatches?search=${over100}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res3.status).toBe(400);
      expect(res3.body.message).toBe('Search query cannot exceed 100 characters.');
    });

    test('G.13: 1,000 characters search query is rejected with HTTP 400 across all three endpoints', async () => {
      const massive = 'b'.repeat(1000);

      const res1 = await request(app)
        .get(`/api/admin/mechanics/pending?search=${massive}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res1.status).toBe(400);
      expect(res1.body.message).toBe('Search query cannot exceed 100 characters.');

      const res2 = await request(app)
        .get(`/api/admin/mechanics?search=${massive}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res2.status).toBe(400);

      const res3 = await request(app)
        .get(`/api/admin/dispatches?search=${massive}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res3.status).toBe(400);
    });

    test('G.14: Non-string search parameter (e.g. array/duplicate keys) returns HTTP 400', async () => {
      const res1 = await request(app)
        .get('/api/admin/mechanics/pending?search=first&search=second')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res1.status).toBe(400);
      expect(res1.body.success).toBe(false);
      expect(res1.body.message).toBe('Search query must be a string.');

      const res2 = await request(app)
        .get('/api/admin/mechanics?search=first&search=second')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res2.status).toBe(400);
      expect(res2.body.message).toBe('Search query must be a string.');

      const res3 = await request(app)
        .get('/api/admin/dispatches?search=first&search=second')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res3.status).toBe(400);
      expect(res3.body.message).toBe('Search query must be a string.');
    });

    // ── G.D: Authorization Regression ─────────────────────────────────────────
    test('G.15: Unauthenticated callers receive HTTP 401 across all three search endpoints', async () => {
      const res1 = await request(app).get('/api/admin/mechanics/pending?search=Speedy');
      expect(res1.status).toBe(401);

      const res2 = await request(app).get('/api/admin/mechanics?search=Speedy');
      expect(res2.status).toBe(401);

      const res3 = await request(app).get('/api/admin/dispatches?search=KA-01');
      expect(res3.status).toBe(401);
    });

    test('G.16: Non-admin users (customer & mechanic) receive HTTP 403 Forbidden across all search endpoints', async () => {
      const tokens = [customerOwnerToken, assignedMechanicToken];
      for (const token of tokens) {
        const res1 = await request(app)
          .get('/api/admin/mechanics/pending?search=Speedy')
          .set('Authorization', `Bearer ${token}`);
        expect(res1.status).toBe(403);

        const res2 = await request(app)
          .get('/api/admin/mechanics?search=Speedy')
          .set('Authorization', `Bearer ${token}`);
        expect(res2.status).toBe(403);

        const res3 = await request(app)
          .get('/api/admin/dispatches?search=KA-01')
          .set('Authorization', `Bearer ${token}`);
        expect(res3.status).toBe(403);
      }
    });
  });

  // ==========================================================================
  // GROUP H: HTTP Security Headers & Content Security Policy (Report-Only) (Phase 3D)
  // ==========================================================================
  describe('Group H: HTTP Security Headers & CSP Report-Only Validation', () => {
    test('H.1: API response includes Content-Security-Policy-Report-Only header', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.headers['content-security-policy-report-only']).toBeDefined();
      expect(typeof res.headers['content-security-policy-report-only']).toBe('string');
    });

    test('H.2: API response DOES NOT include enforced Content-Security-Policy header in Stage A', async () => {
      const res = await request(app).get('/api/health');
      expect(res.headers['content-security-policy']).toBeUndefined();
    });

    test('H.3: CSP Report-Only policy specifies default-src \'self\'', async () => {
      const res = await request(app).get('/api/health');
      const csp = res.headers['content-security-policy-report-only'];
      expect(csp).toMatch(/default-src\s+[^;]*'self'/);
    });

    test('H.4: CSP Report-Only policy configures script-src and script-src-elem for Google Maps, Recaptcha, and inline scripts', async () => {
      const res = await request(app).get('/api/health');
      const csp = res.headers['content-security-policy-report-only'];
      expect(csp).toContain('https://maps.googleapis.com');
      expect(csp).toContain('https://maps.gstatic.com');
      expect(csp).toContain('https://recaptcha.net');
      expect(csp).toContain("'unsafe-inline'");
      expect(csp).toContain("'self'");
    });

    test('H.5: CSP Report-Only policy configures style-src with Google Fonts and inline styles', async () => {
      const res = await request(app).get('/api/health');
      const csp = res.headers['content-security-policy-report-only'];
      expect(csp).toMatch(/style-src\s+[^;]*https:\/\/fonts\.googleapis\.com/);
      expect(csp).toMatch(/style-src\s+[^;]*'unsafe-inline'/);
    });

    test('H.6: CSP Report-Only policy configures img-src with self, data, blob, and Google Maps tiles', async () => {
      const res = await request(app).get('/api/health');
      const csp = res.headers['content-security-policy-report-only'];
      expect(csp).toMatch(/img-src\s+[^;]*'self'/);
      expect(csp).toMatch(/img-src\s+[^;]*data:/);
      expect(csp).toMatch(/img-src\s+[^;]*blob:/);
      expect(csp).toMatch(/img-src\s+[^;]*https:\/\/maps\.googleapis\.com/);
    });

    test('H.7: CSP Report-Only policy configures font-src with Google Fonts CDN and data URIs', async () => {
      const res = await request(app).get('/api/health');
      const csp = res.headers['content-security-policy-report-only'];
      expect(csp).toMatch(/font-src\s+[^;]*https:\/\/fonts\.gstatic\.com/);
      expect(csp).toMatch(/font-src\s+[^;]*data:/);
    });

    test('H.8: CSP Report-Only policy configures connect-src with self, WebSockets, Google APIs, and OpenStreetMap', async () => {
      const res = await request(app).get('/api/health');
      const csp = res.headers['content-security-policy-report-only'];
      expect(csp).toMatch(/connect-src\s+[^;]*ws:/);
      expect(csp).toMatch(/connect-src\s+[^;]*wss:/);
      expect(csp).toMatch(/connect-src\s+[^;]*https:\/\/identitytoolkit\.googleapis\.com/);
      expect(csp).toMatch(/connect-src\s+[^;]*https:\/\/nominatim\.openstreetmap\.org/);
    });

    test('H.9: CSP Report-Only policy configures frame-src with Firebase Auth handlers and OpenStreetMap', async () => {
      const res = await request(app).get('/api/health');
      const csp = res.headers['content-security-policy-report-only'];
      expect(csp).toMatch(/frame-src\s+[^;]*https:\/\/\*\.firebaseapp\.com/);
      expect(csp).toMatch(/frame-src\s+[^;]*https:\/\/recaptcha\.google\.com/);
      expect(csp).toMatch(/frame-src\s+[^;]*https:\/\/www\.openstreetmap\.org/);
    });

    test('H.10: CSP Report-Only policy configures worker-src with self, blob, and gstatic', async () => {
      const res = await request(app).get('/api/health');
      const csp = res.headers['content-security-policy-report-only'];
      expect(csp).toMatch(/worker-src\s+[^;]*'self'/);
      expect(csp).toMatch(/worker-src\s+[^;]*blob:/);
      expect(csp).toMatch(/worker-src\s+[^;]*https:\/\/www\.gstatic\.com/);
    });

    test('H.11: CSP Report-Only policy configures media-src with self, blob, and data for roadside audio notes', async () => {
      const res = await request(app).get('/api/health');
      const csp = res.headers['content-security-policy-report-only'];
      expect(csp).toMatch(/media-src\s+[^;]*'self'/);
      expect(csp).toMatch(/media-src\s+[^;]*blob:/);
      expect(csp).toMatch(/media-src\s+[^;]*data:/);
    });

    test('H.12: CSP Report-Only policy restricts object-src, base-uri, form-action, and frame-ancestors', async () => {
      const res = await request(app).get('/api/health');
      const csp = res.headers['content-security-policy-report-only'];
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("base-uri 'self'");
      expect(csp).toContain("form-action 'self'");
      expect(csp).toContain("frame-ancestors 'self'");
    });

    test('H.13: Referrer-Policy is set to strict-origin-when-cross-origin', async () => {
      const res = await request(app).get('/api/health');
      expect(res.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    });

    test('H.14: Cross-Origin-Opener-Policy is set to same-origin-allow-popups', async () => {
      const res = await request(app).get('/api/health');
      expect(res.headers['cross-origin-opener-policy']).toBe('same-origin-allow-popups');
    });

    test('H.15: Cross-Origin-Resource-Policy is explicitly set to cross-origin', async () => {
      const res = await request(app).get('/api/health');
      expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin');
    });

    test('H.16: Permissions-Policy restricts sensitive APIs while allowing camera, microphone, and geolocation for self', async () => {
      const res = await request(app).get('/api/health');
      const pp = res.headers['permissions-policy'];
      expect(pp).toBeDefined();
      expect(pp).toContain('camera=(self)');
      expect(pp).toContain('microphone=(self)');
      expect(pp).toContain('geolocation=(self)');
      expect(pp).toContain('payment=()');
    });

    test('H.17: Standard security headers X-Content-Type-Options is nosniff', async () => {
      const res = await request(app).get('/api/health');
      expect(res.headers['x-content-type-options']).toBe('nosniff');
    });

    test('H.18: Static uploads route /uploads applies security headers including CSP Report-Only and CORP', async () => {
      const res = await request(app).get('/uploads/aadhaar-6ab54a88f898072338245911-1792931044213.jpg');
      expect(res.headers['content-security-policy-report-only']).toBeDefined();
      expect(res.headers['content-security-policy']).toBeUndefined();
      expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin');
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
      expect(res.headers['permissions-policy']).toBeDefined();
    });
  });
});
