/**
 * Automated API Integration Test Suite: RapidFix Core API & Real Database Lifecycle
 *
 * ARCHITECTURAL INTEGRITY & DATABASE ISOLATION:
 * 1. Connects strictly to an isolated test database ('rapidfix_test_integration') via Mongoose.
 * 2. Never mutates the development or production database ('rapidfix').
 * 3. Asserts that mongoose.connection.name matches 'rapidfix_test_integration' and is distinct from 'rapidfix'.
 * 4. Exercises real Express routes, middleware chains, and controllers via Supertest.
 * 5. Cleans up test collections and drops the isolated test database upon completion in afterAll().
 *
 * EXTERNAL SERVICES:
 * - Real MongoDB persistence: Enabled on isolated test database.
 * - Firebase Phone OTP: Programmatic JWT generation using authentic JWT_SECRET.
 * - Firebase Admin SDK & FCM: Mocked non-blocking messaging client to avoid ESM loader conflict.
 * - Socket.IO: Real Express middleware injection via req.io.
 */

const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const path = require('path');

// Ensure root .env is loaded
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

// Mock external Firebase Admin SDK before server.js load to prevent ESM loader issues with nested 'jose' package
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
const TrustScore = require('../models/TrustScore');

const TEST_DB_NAME = 'rapidfix_test_integration';
const JWT_SECRET = process.env.JWT_SECRET || 'rapidfix_jwt_secret_dev_key_2026';

describe('RapidFix API Integration Test Suite (Isolated Database)', () => {
  let customerUser;
  let customerToken;
  let mechanicUser;
  let mechanicToken;
  let adminUser;
  let adminToken;

  beforeAll(async () => {
    // 1. Establish isolated database connection
    await mongoose.connect(process.env.MONGODB_URI, { dbName: TEST_DB_NAME });

    // 2. Strict Database Isolation Guards
    expect(mongoose.connection.name).toBe(TEST_DB_NAME);
    expect(mongoose.connection.name).not.toBe('rapidfix');

    // 3. Clear any leftover test records in isolated database
    await User.deleteMany({ phone: { $regex: /^\+9199999/ } });
    await Mechanic.deleteMany({ phone: { $regex: /^\+9199999/ } });
    await ServiceRequest.deleteMany({});
    await TrustScore.deleteMany({});

    // 4. Seed Test Customer Persona
    customerUser = await User.create({
      phone: '+919999900001',
      name: 'Integration Test Customer',
      role: 'user',
      isPhoneVerified: true,
    });
    customerToken = jwt.sign(
      { id: customerUser._id.toString(), role: 'user', phone: customerUser.phone },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // 5. Seed Test Mechanic Persona
    mechanicUser = await Mechanic.create({
      phone: '+919999900002',
      name: 'Integration Test Mechanic',
      role: 'mechanic',
      isVerified: false,
      verificationStatus: 'pending',
      isOnline: false,
      isOnDuty: false,
      skills: ['puncture_repair', 'battery_jumpstart'],
      currentLocation: {
        type: 'Point',
        coordinates: [77.5946, 12.9716],
      },
    });
    mechanicToken = jwt.sign(
      { id: mechanicUser._id.toString(), role: 'mechanic', phone: mechanicUser.phone },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // 6. Seed Test Admin Persona
    adminUser = await User.create({
      phone: '+919999900003',
      name: 'Integration Test Admin',
      email: 'admin.integ@rapidfix.com',
      role: 'admin',
      isPhoneVerified: true,
    });
    adminToken = jwt.sign(
      { id: adminUser._id.toString(), role: 'admin', phone: adminUser.phone },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
  }, 30000);

  afterAll(async () => {
    // Drop the isolated integration test database cleanly
    if (mongoose.connection && mongoose.connection.name === TEST_DB_NAME) {
      await mongoose.connection.dropDatabase();
      await mongoose.connection.close();
    }
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 1. DATABASE ISOLATION & SYSTEM HEALTH
  // ───────────────────────────────────────────────────────────────────────────
  describe('1. Database Isolation & System Health', () => {
    test('confirms active connection is strictly bound to rapidfix_test_integration', () => {
      expect(mongoose.connection.readyState).toBe(1); // 1 = connected
      expect(mongoose.connection.name).toBe(TEST_DB_NAME);
      expect(mongoose.connection.name).not.toBe('rapidfix');
    });

    test('GET /api/health returns 200 with OK status and timestamp', async () => {
      const res = await request(app)
        .get('/api/health')
        .expect(200);

      expect(res.body.status).toBe('OK');
      expect(res.body.message).toBe('RapidFix API is running');
      expect(res.body.timestamp).toBeDefined();
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 2. EMERGENCY SOS INTEGRATION
  // ───────────────────────────────────────────────────────────────────────────
  describe('2. Emergency SOS Integration', () => {
    test('GET /api/emergency/contacts seeds and returns statutory Indian helplines', async () => {
      const res = await request(app)
        .get('/api/emergency/contacts')
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.contacts)).toBe(true);
      expect(res.body.contacts.length).toBeGreaterThanOrEqual(4);

      const nhai = res.body.contacts.find((c) => c.number === '1033');
      expect(nhai).toBeDefined();
      expect(nhai.serviceType).toBe('highway');
    });

    test('POST & GET /api/auth/emergency-contacts persists personal emergency contact', async () => {
      const createRes = await request(app)
        .post('/api/auth/emergency-contacts')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          name: 'Emergency Guardian',
          phone: '+919876500001',
          relationship: 'Parent',
          isPrimary: true,
        })
        .expect(201);

      expect(createRes.body.success).toBe(true);
      expect(createRes.body.contact.name).toBe('Emergency Guardian');

      const listRes = await request(app)
        .get('/api/auth/emergency-contacts')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(listRes.body.success).toBe(true);
      expect(listRes.body.contacts.length).toBe(1);
      expect(listRes.body.contacts[0].phone).toBe('9876500001');
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 3. CUSTOMER PROFILE & GARAGE INTEGRATION
  // ───────────────────────────────────────────────────────────────────────────
  describe('3. Customer Profile & Garage Integration', () => {
    test('GET /api/auth/me returns authenticated customer profile', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.user._id).toBe(customerUser._id.toString());
      expect(res.body.user.phone).toBe(customerUser.phone);
    });

    test('PATCH /api/auth/profile updates customer profile in MongoDB', async () => {
      const res = await request(app)
        .patch('/api/auth/profile')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ name: 'Updated Integration Customer' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.user.name).toBe('Updated Integration Customer');

      // Verify direct database persistence
      const updatedInDb = await User.findById(customerUser._id);
      expect(updatedInDb.name).toBe('Updated Integration Customer');
    });

    test('POST & GET /api/auth/vehicles saves customer vehicle to garage', async () => {
      const postRes = await request(app)
        .post('/api/auth/vehicles')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          make: 'Hyundai',
          model: 'i20 Asta',
          year: 2022,
          registrationNo: 'KA-01-MJ-2026',
          fuelType: 'petrol',
          category: 'car',
          isDefault: true,
        })
        .expect(201);

      expect(postRes.body.success).toBe(true);
      expect(postRes.body.vehicles.length).toBe(1);
      expect(postRes.body.vehicles[0].registrationNo).toBe('KA-01-MJ-2026');

      const getRes = await request(app)
        .get('/api/auth/vehicles')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(getRes.body.success).toBe(true);
      expect(getRes.body.vehicles[0].model).toBe('i20 Asta');
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 4. ADMIN VERIFICATION & MECHANIC DUTY GATE
  // ───────────────────────────────────────────────────────────────────────────
  describe('4. Admin Verification & Mechanic Duty Gate', () => {
    test('unapproved mechanic is blocked from going online (HTTP 403)', async () => {
      const res = await request(app)
        .patch('/api/mechanics/status')
        .set('Authorization', `Bearer ${mechanicToken}`)
        .send({ isOnline: true });

      // Mechanic verificationStatus is 'pending', so going online is rejected
      expect([400, 403]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });

    test('admin approves pending mechanic (PATCH /api/admin/mechanics/:id/verify)', async () => {
      const res = await request(app)
        .patch(`/api/admin/mechanics/${mechanicUser._id}/verify`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'approved', note: 'KYC verified in integration test' })
        .expect(200);

      expect(res.body.success).toBe(true);

      const verifiedInDb = await Mechanic.findById(mechanicUser._id);
      expect(verifiedInDb.isVerified).toBe(true);
      expect(verifiedInDb.verificationStatus).toBe('approved');
    });

    test('approved mechanic successfully goes online and updates GPS telemetry', async () => {
      const statusRes = await request(app)
        .patch('/api/mechanics/status')
        .set('Authorization', `Bearer ${mechanicToken}`)
        .send({ isOnline: true })
        .expect(200);

      expect(statusRes.body.success).toBe(true);
      expect(statusRes.body.isOnline).toBe(true);

      const locRes = await request(app)
        .patch('/api/mechanics/location')
        .set('Authorization', `Bearer ${mechanicToken}`)
        .send({ lat: 12.9716, lng: 77.5946 })
        .expect(200);

      expect(locRes.body.success).toBe(true);
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 5. ROADSIDE ASSISTANCE DISPATCH & REPAIR LIFECYCLE
  // ───────────────────────────────────────────────────────────────────────────
  describe('5. Roadside Assistance Dispatch & Repair Lifecycle', () => {
    let createdServiceRequest;

    test('customer creates roadside assistance breakdown request', async () => {
      const res = await request(app)
        .post('/api/requests')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          latitude: 12.9716,
          longitude: 77.5946,
          issueType: 'puncture_repair',
          issueDescription: 'Left front tyre completely flat near MG Road',
          vehicle: { make: 'Hyundai', model: 'i20 Asta' },
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.request).toBeDefined();
      expect(res.body.request.status).toBe('pending');
      expect(res.body.request.arrivalOtp).toMatch(/^\d{4}$/); // 4-digit arrival OTP

      createdServiceRequest = res.body.request;
    });

    test('mechanic atomically claims the pending dispatch request', async () => {
      const res = await request(app)
        .patch(`/api/requests/${createdServiceRequest._id}/accept`)
        .set('Authorization', `Bearer ${mechanicToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.request.status).toBe('accepted');

      const assignedMechId = res.body.request.mechanicId._id || res.body.request.mechanicId;
      expect(assignedMechId.toString()).toBe(mechanicUser._id.toString());

      // Verify mechanic isOnDuty state in DB
      const updatedMechanic = await Mechanic.findById(mechanicUser._id);
      expect(updatedMechanic.isOnDuty).toBe(true);
      expect(updatedMechanic.activeJobId.toString()).toBe(createdServiceRequest._id.toString());
    });

    test('mechanic transitions status to en_route', async () => {
      const res = await request(app)
        .patch(`/api/requests/${createdServiceRequest._id}/status`)
        .set('Authorization', `Bearer ${mechanicToken}`)
        .send({ status: 'en_route' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.status).toBe('en_route');
    });

    test('mechanic marks arrived on location', async () => {
      const res = await request(app)
        .patch(`/api/requests/${createdServiceRequest._id}/status`)
        .set('Authorization', `Bearer ${mechanicToken}`)
        .send({ status: 'arrived' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.status).toBe('arrived');
    });

    test('starting work (in_progress) strictly requires valid 4-digit customer arrival OTP', async () => {
      // 1. Wrong OTP should fail with HTTP 400
      const wrongOtpRes = await request(app)
        .patch(`/api/requests/${createdServiceRequest._id}/status`)
        .set('Authorization', `Bearer ${mechanicToken}`)
        .send({ status: 'in_progress', otp: '9999' })
        .expect(400);

      expect(wrongOtpRes.body.success).toBe(false);
      expect(wrongOtpRes.body.message).toContain('Invalid arrival OTP');

      // 2. Correct OTP succeeds
      const correctOtpRes = await request(app)
        .patch(`/api/requests/${createdServiceRequest._id}/status`)
        .set('Authorization', `Bearer ${mechanicToken}`)
        .send({ status: 'in_progress', otp: createdServiceRequest.arrivalOtp })
        .expect(200);

      expect(correctOtpRes.body.success).toBe(true);
      expect(correctOtpRes.body.status).toBe('in_progress');
    });

    test('mechanic finishes repair work and requests payment settlement', async () => {
      const payPendRes = await request(app)
        .patch(`/api/requests/${createdServiceRequest._id}/status`)
        .set('Authorization', `Bearer ${mechanicToken}`)
        .send({ status: 'payment_pending' })
        .expect(200);

      expect(payPendRes.body.success).toBe(true);
      expect(payPendRes.body.status).toBe('payment_pending');
    });

    test('customer confirms simulated payment and completes job', async () => {
      const res = await request(app)
        .post(`/api/requests/${createdServiceRequest._id}/confirm-payment`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ paymentMethod: 'cash' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.request.status).toBe('completed');

      // Verify mechanic is released from active duty in DB
      const releasedMechanic = await Mechanic.findById(mechanicUser._id);
      expect(releasedMechanic.isOnDuty).toBe(false);
      expect(releasedMechanic.activeJobId).toBeNull();
    });

    test('customer submits multi-dimensional rating and review for completed job', async () => {
      const res = await request(app)
        .post(`/api/requests/${createdServiceRequest._id}/rate`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          rating: 5,
          workQuality: 5,
          punctuality: 5,
          professionalism: 5,
          fairPricing: 4,
          comment: 'Fantastic repair on MG road! Very fast.',
          tip: 50,
        })
        .expect(201);

      expect(res.body.success).toBe(true);

      // Verify TrustScore record persisted in test DB
      const scoreDoc = await TrustScore.findOne({ serviceRequestId: createdServiceRequest._id });
      expect(scoreDoc).toBeDefined();
      expect(scoreDoc.overallRating).toBe(5);
      expect(scoreDoc.workQuality).toBe(5);
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 6. NEGATIVE SECURITY & AUTHORIZATION TESTS
  // ───────────────────────────────────────────────────────────────────────────
  describe('6. Negative Security & Authorization Tests', () => {
    test('rejects unauthenticated request to protected route with HTTP 401', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .expect(401);

      expect(res.body.message).toContain('Not authorized');
    });

    test('rejects tampered or invalid JWT signature with HTTP 401', async () => {
      const tamperedToken = customerToken + 'corrupt';
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${tamperedToken}`)
        .expect(401);

      expect(res.body.message).toContain('invalid token');
    });

    test('blocks regular customer from accessing admin analytics (HTTP 403 Forbidden)', async () => {
      const res = await request(app)
        .get('/api/admin/analytics')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403);

      expect(res.body.message).toContain('Access denied');
    });

    test('rejects creation of service request when coordinates are missing (HTTP 400)', async () => {
      const res = await request(app)
        .post('/api/requests')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          issueType: 'puncture_repair',
          // missing latitude and longitude
        })
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Validation failed');
    });
  });
});
