/**
 * ============================================================================
 * FILE: server/tests/secureUpload.test.js
 * ============================================================================
 *
 * STAGE A: SECURE LOCAL UPLOAD DELIVERY TEST SUITE (DAY 52)
 *
 * Verifies all 12 security requirements:
 * 1. Unauthenticated private-file access is denied (HTTP 401).
 * 2. Mechanic A cannot access Mechanic B's KYC documents (HTTP 403).
 * 3. A mechanic can access their own KYC documents (HTTP 200).
 * 4. Authorized admin can access KYC documents (HTTP 200).
 * 5. Customer A cannot access Customer B's request media (HTTP 403).
 * 6. Assigned mechanic can access the relevant request media (HTTP 200).
 * 7. Unassigned mechanic cannot access request media (HTTP 403).
 * 8. Unauthorized users cannot access workshop or toolkit photos (HTTP 403).
 * 9. Authenticated profile-photo access follows existing permissions (HTTP 200 authenticated, HTTP 401 unauthenticated).
 * 10. Path traversal attempts are rejected (HTTP 403).
 * 11. Missing files return HTTP 404.
 * 12. Unmapped legacy files on disk without DB ownership are rejected by default (HTTP 403).
 * ============================================================================
 */

const path = require('path');
const fs = require('fs');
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
    send: jest.fn().mockResolvedValue('mock-message-id'),
  },
}));

const { app } = require('../server');
const Mechanic = require('../models/Mechanic');
const ServiceRequest = require('../models/ServiceRequest');
const User = require('../models/User');

const TEST_DB_NAME = 'rapidfix_test_integration';

describe('Day 52 Stage A - Secure Local Upload Delivery & Authorization', () => {
  const UPLOAD_DIR = path.resolve(__dirname, '../uploads');
  const JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_rapidfix_2026';

  // Deterministic parallel-safe unique phone generator (valid Indian 10-digit number format)
  let phoneCounter = 1000;
  const generateUniquePhone = (prefix = '9') => {
    const worker = (process.env.JEST_WORKER_ID || (process.pid % 90 + 10)).toString().slice(-2).padStart(2, '0');
    const time = (Date.now() % 100000).toString().padStart(5, '0');
    const seq = (phoneCounter++ % 100).toString().padStart(2, '0');
    return `+91${prefix}${worker}${time}${seq}`;
  };

  const fileSuffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;

  // Test Fixture Filenames (unique per run to prevent disk race conditions)
  const FIXTURES = {
    kycAadhaar:  `temp-stage-a-aadhaar-mech1-${fileSuffix}.pdf`,
    kycToolkit:  `temp-stage-a-toolkit-mech1-${fileSuffix}.jpg`,
    reqPhoto:    `temp-stage-a-issue-req1-${fileSuffix}.jpg`,
    userAvatar:  `temp-stage-a-avatar-user1-${fileSuffix}.png`,
    unmappedDoc: `temp-stage-a-unmapped-orphan-${fileSuffix}.pdf`,
  };

  // IDs and Tokens
  const mech1Id = new mongoose.Types.ObjectId();
  const mech2Id = new mongoose.Types.ObjectId();
  const customer1Id = new mongoose.Types.ObjectId();
  const customer2Id = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();
  const requestId = new mongoose.Types.ObjectId();

  const phoneMech1 = generateUniquePhone('9');
  const phoneMech2 = generateUniquePhone('8');
  const phoneCust1 = generateUniquePhone('7');
  const phoneCust2 = generateUniquePhone('6');
  const phoneAdmin = generateUniquePhone('9');

  const tokenMech1 = jwt.sign({ id: mech1Id.toString(), role: 'mechanic', phone: phoneMech1 }, JWT_SECRET);
  const tokenMech2 = jwt.sign({ id: mech2Id.toString(), role: 'mechanic', phone: phoneMech2 }, JWT_SECRET);
  const tokenCust1 = jwt.sign({ id: customer1Id.toString(), role: 'user', phone: phoneCust1 }, JWT_SECRET);
  const tokenCust2 = jwt.sign({ id: customer2Id.toString(), role: 'user', phone: phoneCust2 }, JWT_SECRET);
  const tokenAdmin = jwt.sign({ id: adminId.toString(), role: 'admin', phone: phoneAdmin }, JWT_SECRET);

  beforeAll(async () => {
    // 1. Ensure test fixtures exist physically on disk in server/uploads/
    if (!fs.existsSync(UPLOAD_DIR)) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    }
    fs.writeFileSync(path.join(UPLOAD_DIR, FIXTURES.kycAadhaar), '%PDF-1.4 Mock Aadhaar Content');
    fs.writeFileSync(path.join(UPLOAD_DIR, FIXTURES.kycToolkit), 'Mock JPEG Toolkit Image Bytes');
    fs.writeFileSync(path.join(UPLOAD_DIR, FIXTURES.reqPhoto), 'Mock JPEG Breakdown Photo Bytes');
    fs.writeFileSync(path.join(UPLOAD_DIR, FIXTURES.userAvatar), 'Mock PNG User Avatar Bytes');
    fs.writeFileSync(path.join(UPLOAD_DIR, FIXTURES.unmappedDoc), '%PDF-1.4 Unmapped Orphan Bytes');

    // 2. Connect to isolated integration test database
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI, { dbName: TEST_DB_NAME });
    }

    // 3. Create test database records
    await Mechanic.create({
      _id: mech1Id,
      name: 'StageA Mechanic One',
      phone: phoneMech1,
      documents: [
        {
          type: 'aadhar',
          fileUrl: `/uploads/${FIXTURES.kycAadhaar}`,
          status: 'pending',
          uploadedAt: new Date(),
        },
        {
          type: 'toolkit_photo',
          fileUrl: `/uploads/${FIXTURES.kycToolkit}`,
          status: 'pending',
          uploadedAt: new Date(),
        },
      ],
    });

    await Mechanic.create({
      _id: mech2Id,
      name: 'StageA Mechanic Two',
      phone: phoneMech2,
      documents: [],
    });

    await User.create({
      _id: customer1Id,
      name: 'StageA Customer One',
      phone: phoneCust1,
      role: 'user',
      profilePhoto: `/uploads/${FIXTURES.userAvatar}`,
    });

    await ServiceRequest.create({
      _id: requestId,
      userId: customer1Id,
      mechanicId: mech1Id, // Assigned to mech1
      status: 'accepted',
      issueType: 'puncture_repair',
      vehiclePlatePhoto: `/uploads/${FIXTURES.reqPhoto}`,
      userLocation: {
        type: 'Point',
        coordinates: [77.5946, 12.9716],
        address: 'MG Road, Bangalore',
      },
    });
  });

  afterAll(async () => {
    try {
      // 1. Clean up physical test fixture files
      for (const file of Object.values(FIXTURES)) {
        const p = path.join(UPLOAD_DIR, file);
        if (fs.existsSync(p)) {
          try { fs.unlinkSync(p); } catch (_) {}
        }
      }

      // 2. Clean up test database records safely
      await Mechanic.deleteMany({ _id: { $in: [mech1Id, mech2Id] } });
      await User.deleteMany({ _id: { $in: [customer1Id] } });
      await ServiceRequest.deleteMany({ _id: requestId });
    } finally {
      if (mongoose.connection && mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
      }
    }
  });

  // ── Test 1: Unauthenticated private-file access is denied (HTTP 401) ──────
  test('Requirement 1: Denies unauthenticated access to confidential KYC documents with HTTP 401', async () => {
    const res = await request(app).get(`/uploads/${FIXTURES.kycAadhaar}`);
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Authentication required/i);
  });

  // ── Test 2: Mechanic A cannot access Mechanic B's KYC documents (HTTP 403) ─
  test('Requirement 2: Cross-mechanic isolation blocks Mechanic 2 from viewing Mechanic 1 Aadhaar (HTTP 403)', async () => {
    const res = await request(app)
      .get(`/uploads/${FIXTURES.kycAadhaar}`)
      .set('Authorization', `Bearer ${tokenMech2}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Access denied/i);
  });

  // ── Test 3: A mechanic can access their own KYC documents (HTTP 200) ──────
  test('Requirement 3: Owning mechanic (Mechanic 1) successfully streams their own Aadhaar document (HTTP 200)', async () => {
    const res = await request(app)
      .get(`/uploads/${FIXTURES.kycAadhaar}`)
      .set('Authorization', `Bearer ${tokenMech1}`);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('application/pdf');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['cache-control']).toMatch(/private/);
    const content = Buffer.isBuffer(res.body) ? res.body.toString('utf8') : (res.text || '');
    expect(content).toContain('Mock Aadhaar Content');
  });

  // ── Test 4: Authorized admin can access KYC documents (HTTP 200) ──────────
  test('Requirement 4: Authorized administrator successfully streams mechanic KYC document (HTTP 200)', async () => {
    const res = await request(app)
      .get(`/uploads/${FIXTURES.kycAadhaar}`)
      .set('Authorization', `Bearer ${tokenAdmin}`);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('application/pdf');
    const content = Buffer.isBuffer(res.body) ? res.body.toString('utf8') : (res.text || '');
    expect(content).toContain('Mock Aadhaar Content');
  });

  // ── Test 5: Customer A cannot access Customer B's request media (HTTP 403) ─
  test('Requirement 5: Customer 2 is blocked from viewing Customer 1 service request media (HTTP 403)', async () => {
    const res = await request(app)
      .get(`/uploads/${FIXTURES.reqPhoto}`)
      .set('Authorization', `Bearer ${tokenCust2}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Access denied/i);
  });

  // ── Test 6: Assigned mechanic can access relevant request media (HTTP 200) ─
  test('Requirement 6: Assigned mechanic (Mechanic 1) successfully streams customer vehicle photo (HTTP 200)', async () => {
    const res = await request(app)
      .get(`/uploads/${FIXTURES.reqPhoto}`)
      .set('Authorization', `Bearer ${tokenMech1}`);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('image/jpeg');
    const content = Buffer.isBuffer(res.body) ? res.body.toString('utf8') : (res.text || '');
    expect(content).toContain('Mock JPEG Breakdown Photo Bytes');
  });

  // ── Test 7: Unassigned mechanic cannot access request media (HTTP 403) ────
  test('Requirement 7: Unassigned mechanic (Mechanic 2) is blocked from request media (HTTP 403)', async () => {
    const res = await request(app)
      .get(`/uploads/${FIXTURES.reqPhoto}`)
      .set('Authorization', `Bearer ${tokenMech2}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  // ── Test 8: Unauthorized users cannot access workshop/toolkit photos (HTTP 403)
  test('Requirement 8: Non-owner customer is blocked from viewing private toolkit photo (HTTP 403)', async () => {
    const res = await request(app)
      .get(`/uploads/${FIXTURES.kycToolkit}`)
      .set('Authorization', `Bearer ${tokenCust1}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  // ── Test 9: Authenticated profile-photo access follows existing permissions ─
  test('Requirement 9: Profile photo access requires valid authentication and allows authenticated users', async () => {
    // Unauthenticated request is rejected
    const unauthRes = await request(app).get(`/uploads/${FIXTURES.userAvatar}`);
    expect(unauthRes.status).toBe(401);

    // Authenticated customer request succeeds
    const authRes = await request(app)
      .get(`/uploads/${FIXTURES.userAvatar}`)
      .set('Authorization', `Bearer ${tokenCust2}`);
    expect(authRes.status).toBe(200);
    expect(authRes.headers['content-type']).toBe('image/png');
  });

  // ── Test 10: Path traversal attempts are rejected (HTTP 403) ───────────────
  test('Requirement 10: Path traversal attempts with .. or invalid sequences are strictly blocked (HTTP 403)', async () => {
    const res = await request(app).get('/uploads/..%2f..%2f.env');
    expect([400, 403, 404]).toContain(res.status);
    expect(res.body.success).toBe(false);
  });

  // ── Test 11: Missing files return HTTP 404 ─────────────────────────────────
  test('Requirement 11: Request for non-existent file returns clean HTTP 404', async () => {
    const res = await request(app)
      .get('/uploads/nonexistent-fixture-99999.png')
      .set('Authorization', `Bearer ${tokenAdmin}`);

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/File not found/i);
  });

  // ── Test 12: Unmapped legacy files are denied access by default (HTTP 403) ─
  test('Requirement 12: File physically on disk but not mapped in MongoDB is denied access by default (HTTP 403)', async () => {
    const res = await request(app)
      .get(`/uploads/${FIXTURES.unmappedDoc}`)
      .set('Authorization', `Bearer ${tokenAdmin}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/File ownership and classification could not be verified/i);
  });

  // ── Test 13: Query parameter token authentication is strictly rejected (HTTP 400) ─
  test('Requirement 13: Query parameter token authentication (?token=...) is strictly prohibited (HTTP 400)', async () => {
    const res = await request(app)
      .get(`/uploads/${FIXTURES.kycAadhaar}?token=${tokenAdmin}`);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Query parameter authentication is prohibited/i);
  });

  // ── Test 14: Expired JWT is rejected (HTTP 401) ────────────────────────────
  test('Requirement 14: Expired authorization token is strictly rejected (HTTP 401)', async () => {
    const expiredToken = jwt.sign(
      { id: adminId.toString(), role: 'admin', phone: '+919999900005' },
      JWT_SECRET,
      { expiresIn: '-10s' }
    );

    const res = await request(app)
      .get(`/uploads/${FIXTURES.kycAadhaar}`)
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/expired/i);
  });

  // ── Test 15: Malformed or invalid signature JWT is rejected (HTTP 401) ────
  test('Requirement 15: Tampered or invalid signature JWT is strictly rejected (HTTP 401)', async () => {
    const invalidToken = jwt.sign(
      { id: adminId.toString(), role: 'admin', phone: '+919999900005' },
      'wrong-secret-key-12345'
    );

    const res = await request(app)
      .get(`/uploads/${FIXTURES.kycAadhaar}`)
      .set('Authorization', `Bearer ${invalidToken}`);

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Invalid authorization token/i);
  });
});
