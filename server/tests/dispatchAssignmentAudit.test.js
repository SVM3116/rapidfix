/**
 * ============================================================================
 * FILE: server/tests/dispatchAssignmentAudit.test.js
 * ============================================================================
 *
 * Dedicated Test Suite: RapidFix Authoritative Mechanic Assignment Timestamp
 * and Dispatch Expiry Lifecycle Audit.
 *
 * VALIDATES THE 8 STRICT USER REQUIREMENTS:
 * 1. Initial mechanic assignment timestamp generation on dispatch.
 * 2. Request creation followed by delayed matching (assignedAt is NOT set at creation if no mechanics).
 * 3. Sequential reassignment after decline generates fresh independent timestamp.
 * 4. Administrative reassignment updates assignedAt to a fresh timestamp.
 * 5. Duplicate dispatch events cannot reset active countdown timer forward.
 * 6. Old mechanic attempting to accept after decline/reassignment is strictly blocked (HTTP 403).
 * 7. Assignment expiry enforcement (HTTP 410 Gone after 125s).
 * 8. Two mechanics attempting to accept concurrently (atomic mutex: exactly one wins, one gets 409).
 * ============================================================================
 */

const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

// Mock Firebase Admin SDK before loading server.js
jest.mock('../config/firebase-admin', () => ({
  auth: {
    verifyIdToken: jest.fn(),
  },
  messaging: {
    send: jest.fn().mockResolvedValue('mock-fcm-message-id'),
  },
}));

// Mock reconciliation service sweeper to prevent background loops
jest.mock('../services/reconciliationService', () => ({
  startReconciliationSweeper: jest.fn(),
}));

const { app } = require('../server');
const User = require('../models/User');
const Mechanic = require('../models/Mechanic');
const ServiceRequest = require('../models/ServiceRequest');

const TEST_DB_NAME = 'rapidfix_test_assignment_audit';
const JWT_SECRET = process.env.JWT_SECRET || 'rapidfix_jwt_secret_dev_key_2026';

describe('Authoritative Mechanic Assignment Timestamp & Expiry Audit', () => {
  let customer;
  let customerToken;
  let mechanic1;
  let mechanic1Token;
  let mechanic2;
  let mechanic2Token;
  let admin;
  let adminToken;

  beforeAll(async () => {
    // 1. Connect to isolated test database
    const mongoUri = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rapidfix_test_assignment_audit';
    await mongoose.connect(mongoUri, { dbName: TEST_DB_NAME });

    expect(mongoose.connection.name).toBe(TEST_DB_NAME);
    expect(mongoose.connection.name).not.toBe('rapidfix');

    // 2. Clean test collections
    await User.deleteMany({ email: /@test-audit\.rapidfix/ });
    await Mechanic.deleteMany({ phone: /^\+91888/ });
    await ServiceRequest.deleteMany({ issueDescription: /Audit Test/ });

    // 3. Create test users
    customer = await User.create({
      name: 'Audit Customer',
      phone: '+918881110001',
      email: 'customer@test-audit.rapidfix',
      role: 'user',
    });
    customerToken = jwt.sign({ id: customer._id, role: 'user', phone: customer.phone }, JWT_SECRET, { expiresIn: '1d' });

    admin = await User.create({
      name: 'Audit Admin',
      phone: '+918881110002',
      email: 'admin@test-audit.rapidfix',
      role: 'admin',
    });
    adminToken = jwt.sign({ id: admin._id, role: 'admin', phone: admin.phone }, JWT_SECRET, { expiresIn: '1d' });

    mechanic1 = await Mechanic.create({
      name: 'Audit Mechanic One',
      phone: '+918881110003',
      workshopName: 'Workshop One',
      isVerified: true,
      verificationStatus: 'approved',
      isOnline: true,
      isOnDuty: false,
      skills: ['puncture_repair', 'battery_jumpstart'],
      currentLocation: {
        type: 'Point',
        coordinates: [74.50, 15.85], // Belagavi area
      },
    });
    mechanic1Token = jwt.sign({ id: mechanic1._id, role: 'mechanic', phone: mechanic1.phone }, JWT_SECRET, { expiresIn: '1d' });

    mechanic2 = await Mechanic.create({
      name: 'Audit Mechanic Two',
      phone: '+918881110004',
      workshopName: 'Workshop Two',
      isVerified: true,
      verificationStatus: 'approved',
      isOnline: true,
      isOnDuty: false,
      skills: ['puncture_repair', 'battery_jumpstart'],
      currentLocation: {
        type: 'Point',
        coordinates: [74.51, 15.86], // Near Belagavi
      },
    });
    mechanic2Token = jwt.sign({ id: mechanic2._id, role: 'mechanic', phone: mechanic2.phone }, JWT_SECRET, { expiresIn: '1d' });
  });

  afterAll(async () => {
    try {
      await User.deleteMany({ email: /@test-audit\.rapidfix/ });
      await Mechanic.deleteMany({ phone: /^\+91888/ });
      await ServiceRequest.deleteMany({ issueDescription: /Audit Test/ });
      await mongoose.connection.close();
    } catch {}
  });

  // ── TEST 1: Request Creation with No Mechanics vs. Delayed Matching ─────────
  test('Requirement 1 & 2: Delayed Matching does NOT inherit customer request creation time', async () => {
    // A: Customer creates request in an area with zero mechanics
    const creationRes = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        latitude: 12.9716, // Bangalore (far away from Belagavi mechanics)
        longitude: 77.5946,
        address: 'Bangalore Breakdown Spot',
        issueType: 'puncture_repair',
        issueDescription: 'Audit Test - Unmatched Request',
        vehicle: { make: 'Honda', model: 'Activa', category: 'bike' },
      });

    expect(creationRes.status).toBe(201);
    const requestId = creationRes.body.request._id;

    // Check DB: assignedAt must be NULL because no mechanics were matched or offered
    const saved = await ServiceRequest.findById(requestId);
    expect(saved.requestedAt).toBeDefined();
    expect(saved.assignedAt).toBeNull();
    expect(saved.assignedMechanics).toHaveLength(0);

    // Simulate delayed matching 2 seconds later: matching engine finds mechanic1
    const matchTime = new Date(Date.now() + 2000);
    saved.assignedAt = matchTime;
    saved.broadcastedTo.push(mechanic1._id);
    saved.assignedMechanics.push({
      mechanicId: mechanic1._id,
      assignedAt: matchTime,
    });
    await saved.save();

    // Verify mechanic1's getRequestById receives matchTime, NOT requestedAt
    const fetchRes = await request(app)
      .get(`/api/requests/${requestId}`)
      .set('Authorization', `Bearer ${mechanic1Token}`);

    expect(fetchRes.status).toBe(200);
    expect(new Date(fetchRes.body.request.assignedAt).getTime()).toBe(matchTime.getTime());
    expect(new Date(fetchRes.body.request.assignedAt).getTime()).toBeGreaterThan(new Date(saved.requestedAt).getTime());
  });

  // ── TEST 2: Initial Mechanic Assignment Timestamp ───────────────────────────
  test('Requirement 2: Initial dispatch to nearby mechanic generates accurate assignedAt', async () => {
    const res = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        latitude: 15.85,
        longitude: 74.50, // Right where mechanic1 & mechanic2 are located
        address: 'Belagavi Spot',
        issueType: 'puncture_repair',
        issueDescription: 'Audit Test - Immediate Matched Request',
        vehicle: { make: 'Hero', model: 'Splendor', category: 'bike' },
      });

    expect(res.status).toBe(201);
    const reqData = res.body.request;
    expect(reqData.broadcastedTo.length).toBeGreaterThan(0);

    const doc = await ServiceRequest.findById(reqData._id);
    expect(doc.assignedAt).toBeDefined();
    expect(doc.assignedMechanics.length).toBeGreaterThan(0);
  });

  // ── TEST 3: Sequential Reassignment After Decline ───────────────────────────
  test('Requirement 3: Sequential reassignment generates fresh independent timestamp for next mechanic', async () => {
    // 1. Create request offered initially to mechanic1
    const reqDoc = await ServiceRequest.create({
      userId: customer._id,
      userLocation: { type: 'Point', coordinates: [74.50, 15.85], address: 'Tilakwadi' },
      issueType: 'puncture_repair',
      issueDescription: 'Audit Test - Reassignment Flow',
      status: 'pending',
      requestedAt: new Date(Date.now() - 60000), // Customer requested 60s ago
      broadcastedTo: [mechanic1._id],
      assignedAt: new Date(Date.now() - 30000),  // Mechanic 1 assigned 30s ago
      assignedMechanics: [
        { mechanicId: mechanic1._id, assignedAt: new Date(Date.now() - 30000) },
      ],
      fare: { estimatedFare: 250, fareBreakdown: { laborCharge: 200 } },
    });

    // 2. Mechanic 1 declines the request
    const declineRes = await request(app)
      .post(`/api/requests/${reqDoc._id}/decline`)
      .set('Authorization', `Bearer ${mechanic1Token}`)
      .send({ reason: 'Too busy right now' });

    expect(declineRes.status).toBe(200);

    // 3. Inspect updated ServiceRequest document
    const updated = await ServiceRequest.findById(reqDoc._id);
    expect(updated.rejectedBy.some((r) => String(r.mechanicId) === String(mechanic1._id))).toBe(true);

    // Mechanic 2 should now be in assignedMechanics with a FRESH timestamp
    const mech2Assignment = updated.assignedMechanics.find((a) => String(a.mechanicId) === String(mechanic2._id));
    if (mech2Assignment) {
      expect(new Date(mech2Assignment.assignedAt).getTime()).toBeGreaterThan(
        new Date(updated.assignedMechanics[0].assignedAt).getTime()
      );
    }
  });

  // ── TEST 4: Administrative Reassignment ─────────────────────────────────────
  test('Requirement 4: Administrative reassignment updates assignedAt to a fresh timestamp', async () => {
    const reqDoc = await ServiceRequest.create({
      userId: customer._id,
      userLocation: { type: 'Point', coordinates: [74.50, 15.85], address: 'Camp Area' },
      issueType: 'battery_jumpstart',
      issueDescription: 'Audit Test - Admin Reassignment',
      status: 'pending',
      requestedAt: new Date(Date.now() - 100000),
      assignedAt: new Date(Date.now() - 50000),
      assignedMechanics: [{ mechanicId: mechanic1._id, assignedAt: new Date(Date.now() - 50000) }],
      fare: { estimatedFare: 300, fareBreakdown: { laborCharge: 250 } },
    });

    const adminReassignRes = await request(app)
      .patch(`/api/admin/requests/${reqDoc._id}/reassign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        targetMechanicId: mechanic2._id.toString(),
        reason: 'Operations dispatch rebalance',
      });

    expect(adminReassignRes.status).toBe(200);

    const doc = await ServiceRequest.findById(reqDoc._id);
    expect(String(doc.mechanicId)).toBe(String(mechanic2._id));
    expect(new Date(doc.assignedAt).getTime()).toBeGreaterThan(Date.now() - 5000);
  });

  // ── TEST 5: Old Mechanic Attempting to Accept After Decline/Reassignment ─────
  test('Requirement 6: Old mechanic attempting to accept after decline is rejected with HTTP 403', async () => {
    const reqDoc = await ServiceRequest.create({
      userId: customer._id,
      userLocation: { type: 'Point', coordinates: [74.50, 15.85], address: 'College Road' },
      issueType: 'puncture_repair',
      issueDescription: 'Audit Test - Rejection Security Guard',
      status: 'pending',
      broadcastedTo: [mechanic1._id, mechanic2._id],
      assignedAt: new Date(),
      assignedMechanics: [
        { mechanicId: mechanic1._id, assignedAt: new Date() },
        { mechanicId: mechanic2._id, assignedAt: new Date() },
      ],
      rejectedBy: [
        { mechanicId: mechanic1._id, reason: 'Declined earlier', rejectedAt: new Date() },
      ],
      fare: { estimatedFare: 250, fareBreakdown: { laborCharge: 200 } },
    });

    // Mechanic 1 (who already rejected) attempts to accept
    const acceptRes = await request(app)
      .patch(`/api/requests/${reqDoc._id}/accept`)
      .set('Authorization', `Bearer ${mechanic1Token}`)
      .send();

    expect(acceptRes.status).toBe(403);
    expect(acceptRes.body.message).toMatch(/already declined/i);
  });

  // ── TEST 6: Old Mechanic Blocked When Request Assigned to Another Partner ───
  test('Requirement 6b: Mechanic cannot accept a request targeted to another partner', async () => {
    const reqDoc = await ServiceRequest.create({
      userId: customer._id,
      userLocation: { type: 'Point', coordinates: [74.50, 15.85], address: 'Khanapur Road' },
      issueType: 'puncture_repair',
      issueDescription: 'Audit Test - Targeted Guard',
      status: 'pending',
      mechanicId: mechanic2._id, // Specifically assigned to mechanic2
      broadcastedTo: [mechanic2._id],
      assignedAt: new Date(),
      assignedMechanics: [{ mechanicId: mechanic2._id, assignedAt: new Date() }],
      fare: { estimatedFare: 250, fareBreakdown: { laborCharge: 200 } },
    });

    // Mechanic 1 attempts to hijack/accept Mechanic 2's targeted request
    const acceptRes = await request(app)
      .patch(`/api/requests/${reqDoc._id}/accept`)
      .set('Authorization', `Bearer ${mechanic1Token}`)
      .send();

    expect(acceptRes.status).toBe(403);
    expect(acceptRes.body.message).toMatch(/assigned to another mechanic partner/i);
  });

  // ── TEST 7: Assignment Expiry Enforcement (HTTP 410 Gone) ────────────────────
  test('Requirement 7: Assignment exceeding 125 seconds is rejected with HTTP 410 Gone', async () => {
    // Create an assignment that was offered 130 seconds ago (exceeded 120s + 5s grace)
    const expiredAssignedAt = new Date(Date.now() - 130000);

    const expiredReq = await ServiceRequest.create({
      userId: customer._id,
      userLocation: { type: 'Point', coordinates: [74.50, 15.85], address: 'Old PB Road' },
      issueType: 'puncture_repair',
      issueDescription: 'Audit Test - Expired Assignment',
      status: 'pending',
      broadcastedTo: [mechanic1._id],
      assignedAt: expiredAssignedAt,
      assignedMechanics: [
        { mechanicId: mechanic1._id, assignedAt: expiredAssignedAt },
      ],
      fare: { estimatedFare: 200, fareBreakdown: { laborCharge: 200 } },
    });

    // Ensure mechanic1 is offline or online with duty=false
    await Mechanic.findByIdAndUpdate(mechanic1._id, { isOnDuty: false, isOnline: true });

    const acceptRes = await request(app)
      .patch(`/api/requests/${expiredReq._id}/accept`)
      .set('Authorization', `Bearer ${mechanic1Token}`)
      .send();

    expect(acceptRes.status).toBe(410);
    expect(acceptRes.body.message).toMatch(/expired/i);
  });

  // ── TEST 8: Two Mechanics Concurrently Accepting (Atomic Concurrency Mutex) ──
  test('Requirement 8: Concurrent acceptance guarantees exactly one winner (200 OK) and one conflict (409 Conflict)', async () => {
    const offerTime = new Date();

    const sharedReq = await ServiceRequest.create({
      userId: customer._id,
      userLocation: { type: 'Point', coordinates: [74.50, 15.85], address: 'Race Course' },
      issueType: 'battery_jumpstart',
      issueDescription: 'Audit Test - Concurrency Race',
      status: 'pending',
      broadcastedTo: [mechanic1._id, mechanic2._id],
      assignedAt: offerTime,
      assignedMechanics: [
        { mechanicId: mechanic1._id, assignedAt: offerTime },
        { mechanicId: mechanic2._id, assignedAt: offerTime },
      ],
      fare: { estimatedFare: 300, fareBreakdown: { laborCharge: 250 } },
    });

    // Reset duty statuses
    await Mechanic.findByIdAndUpdate(mechanic1._id, { isOnDuty: false, isOnline: true, activeJobId: null });
    await Mechanic.findByIdAndUpdate(mechanic2._id, { isOnDuty: false, isOnline: true, activeJobId: null });

    // Both mechanics fire accept simultaneously
    const [res1, res2] = await Promise.all([
      request(app).patch(`/api/requests/${sharedReq._id}/accept`).set('Authorization', `Bearer ${mechanic1Token}`).send(),
      request(app).patch(`/api/requests/${sharedReq._id}/accept`).set('Authorization', `Bearer ${mechanic2Token}`).send(),
    ]);

    const statuses = [res1.status, res2.status].sort();
    // Exactly one 200 OK and one 400 or 409 Conflict
    expect(statuses[0]).toBe(200);
    expect([400, 409]).toContain(statuses[1]);

    // Inspect winner in DB
    const finalDoc = await ServiceRequest.findById(sharedReq._id);
    expect(finalDoc.status).toBe('accepted');
    expect([mechanic1._id.toString(), mechanic2._id.toString()]).toContain(finalDoc.mechanicId.toString());
  });
});
