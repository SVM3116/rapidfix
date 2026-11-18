/**
 * ============================================================================
 * FILE: server/tests/runRealImageStorageTest.js
 * ============================================================================
 *
 * RAPIDFIX DAY 54 — PHASE 2.3: AUTHENTIC REAL CLOUD STORAGE INTEGRATION RUNNER
 *
 * Executes the complete real HTTP upload & authenticated retrieval lifecycle
 * directly in native Node.js (outside Jest's ESM loader conflict).
 *
 * UNMOCKED LIVE CLOUD STORAGE:
 * - Target Bucket: rapidfix-efafd.firebasestorage.app
 * - Target Folder: requests/
 * - Staged Zero-Trust Authorization (Case D)
 * - Exact Byte Comparison
 * - Clean deletion of test cloud object
 * ============================================================================
 */

// Set environment flags FIRST before loading any server or config modules
process.env.NODE_ENV = 'test';
process.env.TEST_MONGODB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/rapidfix_test_e2e';

const path = require('path');
const assert = require('assert');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

// Ensure local test MongoDB is targeted
const TEST_MONGO_URI = process.env.TEST_MONGODB_URI;

// Import real unmocked services and app
const { app } = require('../server');
const storageService = require('../services/storageService');
const { getStorageBucket, activeProjectId } = require('../config/firebase-admin');
const User = require('../models/User');

// 1x1 valid transparent PNG binary fixture (68 bytes)
const SAMPLE_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

const JWT_SECRET = process.env.JWT_SECRET || 'rapidfix_test_secret_for_e2e_jwt_1234567890';

async function runRealStorageIntegrationLifecycle() {
  console.log('\n================================================================');
  console.log('DAY 54 PHASE 2.3: REAL CLOUD STORAGE INTEGRATION LIFECYCLE');
  console.log('================================================================');
  console.log(`[Config] Active Cloud Project: ${activeProjectId}`);
  console.log(`[Config] Target Storage Bucket: ${getStorageBucket().name}`);
  console.log(`[Config] Database URI: ${TEST_MONGO_URI}`);

  // Connect to isolated test database
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(TEST_MONGO_URI);
  } else if (mongoose.connection.readyState === 2) {
    await new Promise((resolve) => mongoose.connection.once('open', resolve));
  }
  assert.strictEqual(mongoose.connection.readyState, 1, 'MongoDB connection must be ready (state 1)');
  console.log(`[Database] Connected to ${mongoose.connection.name}`);

  // Generate unique phone numbers for test users
  const ts = Date.now().toString().slice(-6);
  const testCustomerPhone = `+919988${ts}`;
  const unauthCustomerPhone = `+919911${ts}`;

  let testCustomer = null;
  let unauthorizedCustomer = null;
  let uploadedCloudRef = null;
  let uploadedCloudPath = null;

  try {
    // Seed real customer records in test DB so protect middleware succeeds
    testCustomer = await User.create({
      name: 'Test Storage Customer',
      phone: testCustomerPhone,
      role: 'user',
    });

    unauthorizedCustomer = await User.create({
      name: 'Unauthorized Customer',
      phone: unauthCustomerPhone,
      role: 'user',
    });

    const testCustomerId = testCustomer._id;
    const unauthorizedCustomerId = unauthorizedCustomer._id;

    console.log(`[Identities] Seeded uploader customer: ${testCustomerId} (${testCustomerPhone})`);
    console.log(`[Identities] Seeded unauthorized customer: ${unauthorizedCustomerId} (${unauthCustomerPhone})`);

    const customerToken = jwt.sign(
      { id: testCustomerId.toString(), role: 'user', phone: testCustomerPhone },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const unauthCustomerToken = jwt.sign(
      { id: unauthorizedCustomerId.toString(), role: 'user', phone: unauthCustomerPhone },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    // ── Step 1-4: Multipart Upload to POST /api/requests/upload-media ────────
    console.log('\n[Lifecycle Step 1] Submitting real multipart upload with field "file"...');
    const uploadRes = await request(app)
      .post('/api/requests/upload-media')
      .set('Authorization', `Bearer ${customerToken}`)
      .attach('file', SAMPLE_PNG_BUFFER, 'vehicle_plate_test.png');

    assert.strictEqual(uploadRes.status, 200, `Upload failed with status ${uploadRes.status}: ${JSON.stringify(uploadRes.body)}`);
    assert.strictEqual(uploadRes.body.success, true, 'Upload response success flag must be true');
    assert(uploadRes.body.data, 'Upload response must include data payload');
    assert.strictEqual(uploadRes.body.data.storageMode, 'cloud', 'Storage mode must be cloud (not fallback)');
    assert.strictEqual(uploadRes.body.data.mediaType, 'image', 'Classified media type must be image');

    uploadedCloudRef = uploadRes.body.data.fileUrl;
    console.log(`[Lifecycle Step 2] Upload succeeded! Storage reference: ${uploadedCloudRef}`);
    assert(/^storage:\/\/requests\/[a-f0-9-]+\.png$/.test(uploadedCloudRef), `Reference must match storage://requests/<uuid>.png, got ${uploadedCloudRef}`);
    uploadedCloudPath = uploadedCloudRef.replace(/^storage:\/\//, '');

    // ── Step 5-6: Verify GCS Object Existence & Server-Controlled Metadata ───
    console.log(`\n[Lifecycle Step 3] Inspecting real Cloud Storage object at ${uploadedCloudPath}...`);
    const bucket = getStorageBucket();
    const gcsFile = bucket.file(uploadedCloudPath);

    const [exists] = await gcsFile.exists();
    assert.strictEqual(exists, true, `Uploaded object must physically exist in Cloud Storage: ${uploadedCloudPath}`);
    console.log(' -> GCS object physically exists: TRUE');

    const [metadata] = await gcsFile.getMetadata();
    console.log(` -> Content-Type: ${metadata.contentType}`);
    console.log(` -> Server Metadata: ${JSON.stringify(metadata.metadata)}`);

    assert.strictEqual(metadata.contentType, 'image/png', 'GCS Content-Type must be image/png');
    assert(metadata.metadata, 'Object must carry custom metadata');
    assert.strictEqual(metadata.metadata.userId, testCustomerId.toString(), `Server-stamped userId metadata must match test customer ID (${testCustomerId})`);
    assert.strictEqual(metadata.metadata.mediaType, 'image', 'Metadata mediaType must be image');

    // ── Step 7-8: Authenticated Retrieval via Reverse Proxy & Byte Integrity ─
    console.log(`\n[Lifecycle Step 4] Retrieving object via reverse proxy: GET /uploads/${uploadedCloudPath}...`);
    const streamRes = await request(app)
      .get(`/uploads/${uploadedCloudPath}`)
      .set('Authorization', `Bearer ${customerToken}`);

    assert.strictEqual(streamRes.status, 200, `Reverse proxy retrieval failed with status ${streamRes.status}`);
    assert.strictEqual(streamRes.headers['content-type'], 'image/png', 'Streamed Content-Type header must be image/png');
    assert(Buffer.isBuffer(streamRes.body), 'Response body must be binary buffer');
    assert.strictEqual(streamRes.body.length, SAMPLE_PNG_BUFFER.length, `Body length (${streamRes.body.length}) must match sample fixture (${SAMPLE_PNG_BUFFER.length})`);
    assert(streamRes.body.equals(SAMPLE_PNG_BUFFER), 'Retrieved binary bytes must match original fixture byte-for-byte');
    console.log(` -> Retrieved ${streamRes.body.length} bytes successfully. Exact byte integrity: MATCH`);

    // ── Step 9: Unauthorized Customer Rejection (HTTP 403) ───────────────────
    console.log('\n[Lifecycle Step 5] Testing unauthorized customer access...');
    const unauthRes = await request(app)
      .get(`/uploads/${uploadedCloudPath}`)
      .set('Authorization', `Bearer ${unauthCustomerToken}`);

    assert.strictEqual(unauthRes.status, 403, `Unauthorized customer should receive 403, got ${unauthRes.status}`);
    assert.strictEqual(unauthRes.body.success, false, 'Unauthorized response success flag must be false');
    console.log(' -> Unauthorized customer rejected: HTTP 403 Forbidden');

    // ── Step 10: Unauthenticated Request Rejection (HTTP 401) ─────────────────
    console.log('\n[Lifecycle Step 6] Testing unauthenticated access...');
    const anonRes = await request(app)
      .get(`/uploads/${uploadedCloudPath}`);

    assert.strictEqual(anonRes.status, 401, `Anonymous request should receive 401, got ${anonRes.status}`);
    assert.strictEqual(anonRes.body.success, false, 'Anonymous response success flag must be false');
    console.log(' -> Anonymous request rejected: HTTP 401 Unauthorized');

    // ── Step 11: Cleanup Verification ────────────────────────────────────────
    console.log('\n[Lifecycle Step 7] Deleting uploaded cloud test object...');
    const deleted = await storageService.deleteObject(uploadedCloudRef);
    assert.strictEqual(deleted, true, 'storageService.deleteObject must return true');

    const [existsAfter] = await gcsFile.exists();
    assert.strictEqual(existsAfter, false, 'Cloud object must no longer exist after deletion');
    console.log(' -> Cloud object deletion verified: CLEAN');
    uploadedCloudRef = null;

    console.log('\n================================================================');
    console.log('REAL CLOUD STORAGE INTEGRATION LIFECYCLE: ALL 7 STEPS PASSED');
    console.log('================================================================\n');
  } catch (err) {
    console.error('\n[FATAL LIFECYCLE ERROR]', err);
    throw err;
  } finally {
    if (uploadedCloudRef) {
      try {
        await storageService.deleteObject(uploadedCloudRef);
        console.log(`[Emergency Cleanup] Deleted ${uploadedCloudRef}`);
      } catch (cleanErr) {
        console.error('[Emergency Cleanup Failed]', cleanErr.message);
      }
    }
    // Clean up test DB records
    if (testCustomer && testCustomer._id) {
      await User.deleteOne({ _id: testCustomer._id });
    }
    if (unauthorizedCustomer && unauthorizedCustomer._id) {
      await User.deleteOne({ _id: unauthorizedCustomer._id });
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

runRealStorageIntegrationLifecycle()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
