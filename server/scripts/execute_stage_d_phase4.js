/**
 * ============================================================================
 * FILE: server/scripts/execute_stage_d_phase4.js
 * ============================================================================
 *
 * RAPIDFIX DAY 52 — STAGE D PHASE 4: CONTROLLED MIGRATION EXECUTION
 *
 * Reuses the 13 verified cloud objects in rapidfix-efafd.firebasestorage.app
 * and safely updates the 31 MongoDB reference points with compare-and-set
 * protection, fresh pre-execution backup, atomic journal, and automatic rollback.
 * ============================================================================
 */

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const http = require('http');
const express = require('express');
const jwt = require('jsonwebtoken');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const { getStorageBucket } = require('../config/firebase-admin');

const UPLOADS_DIR = path.resolve(__dirname, '../uploads');
const BACKUP_DIR = path.resolve(__dirname, '../backups');
const RECON_DATA_PATH = path.resolve(__dirname, '../stage_d_phase3_reconciliation_data.json');
const PRE_EXEC_BACKUP_PATH = path.join(BACKUP_DIR, 'stage_d_pre_execution_backup.json');
const JOURNAL_PATH = path.join(BACKUP_DIR, 'stage_d_migration_journal.json');

const JWT_SECRET = process.env.JWT_SECRET || 'rapidfix_jwt_secret_dev_2026';

async function streamToHashAndSize(readableStream) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    let size = 0;
    readableStream.on('data', (chunk) => {
      size += chunk.length;
      hash.update(chunk);
    });
    readableStream.on('end', () => {
      resolve({ size, sha256: hash.digest('hex') });
    });
    readableStream.on('error', (err) => {
      reject(err);
    });
  });
}

async function runControlledExecution() {
  const startTime = new Date().toISOString();
  console.log('========================================================================');
  console.log(' RAPIDFIX DAY 52 — STAGE D PHASE 4: CONTROLLED MIGRATION EXECUTION');
  console.log(` Start Timestamp: ${startTime}`);
  console.log('========================================================================\n');

  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }

  // Load reconciliation data
  if (!fs.existsSync(RECON_DATA_PATH)) {
    throw new Error(`Reconciliation data missing: ${RECON_DATA_PATH}`);
  }
  const reconData = JSON.parse(fs.readFileSync(RECON_DATA_PATH, 'utf8'));

  const journal = {
    startedAt: startTime,
    project: 'rapidfix-efafd',
    bucket: 'rapidfix-efafd.firebasestorage.app',
    status: 'IN_PROGRESS',
    preflightChecks: {},
    backupDetails: {},
    updates: [],
    readBackResults: [],
    httpVerification: {},
    finalPreservation: {},
    completedAt: null,
  };

  const bucket = getStorageBucket();
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✓ Connected to MongoDB Atlas');
  const Mechanic = require('../models/Mechanic');
  const ServiceRequest = require('../models/ServiceRequest');
  const User = require('../models/User');

  let executionPhase = 'PREFLIGHT';
  let appliedUpdates = [];

  try {
    // ── PHASE 1: PRE-EXECUTION SAFETY CHECK ──────────────────────────────────
    console.log('▶ [PHASE 1] Pre-Execution Safety Verification...');

    // 1.1 Verify local uploads count
    const localFiles = fs.readdirSync(UPLOADS_DIR);
    console.log(`  - Local files in server/uploads: ${localFiles.length} (Expected: 193)`);
    if (localFiles.length !== 193) {
      throw new Error(`Preflight failed: Expected 193 local files, found ${localFiles.length}`);
    }

    // 1.2 Verify 13 cloud objects exist and SHA-256 matches bit-for-bit
    console.log('  - Verifying 13 existing cloud objects in Firebase Storage...');
    for (const item of reconData.reconciliationTable) {
      const fileObj = bucket.file(item.cloudPath);
      const [exists] = await fileObj.exists();
      if (!exists) {
        throw new Error(`Preflight failed: Cloud object missing: ${item.cloudPath}`);
      }
      const stream = fileObj.createReadStream();
      const { size, sha256 } = await streamToHashAndSize(stream);
      if (size !== item.cloudSize || sha256 !== item.cloudSha256) {
        throw new Error(`Preflight failed: SHA-256 mismatch for ${item.cloudPath}`);
      }
    }
    console.log('  ✓ All 13 existing cloud objects verified bit-for-bit.');

    // 1.3 Verify MongoDB references are currently in original /uploads/... state
    console.log('  - Verifying 31 references currently match original /uploads/... paths...');
    const liveMechanicPre = await Mechanic.findById('6ae861483349b42677dceecd').lean();
    if (!liveMechanicPre) throw new Error('Mechanic Manoj Kumar V not found in DB');

    for (let i = 0; i < 4; i++) {
      const expectedOld = reconData.referencePlan[i].currentValue;
      if (liveMechanicPre.documents[i].fileUrl !== expectedOld) {
        throw new Error(`Preflight failed: Mechanic doc ${i} reference mismatch: expected=${expectedOld}, found=${liveMechanicPre.documents[i].fileUrl}`);
      }
    }

    const srPlanItems = reconData.referencePlan.slice(4);
    const uniqueSrIds = Array.from(new Set(srPlanItems.map((p) => p.documentId)));
    const liveSrsPre = await ServiceRequest.find({ _id: { $in: uniqueSrIds } }).lean();

    for (const planItem of srPlanItems) {
      const liveSr = liveSrsPre.find((s) => s._id.toString() === planItem.documentId);
      if (!liveSr) throw new Error(`Preflight failed: SR ${planItem.documentId} not found`);

      let currentVal = null;
      if (planItem.fieldPath.startsWith('issuePhotos[')) {
        const idx = parseInt(planItem.fieldPath.match(/\d+/)[0], 10);
        currentVal = liveSr.issuePhotos[idx];
      } else if (planItem.fieldPath === 'vehiclePlatePhoto') {
        currentVal = liveSr.vehiclePlatePhoto;
      }

      if (currentVal !== planItem.currentValue) {
        throw new Error(`Preflight failed: ${planItem.documentId} ${planItem.fieldPath} expected=${planItem.currentValue}, found=${currentVal}`);
      }
    }
    console.log('  ✓ All 31 references confirmed in original /uploads/... state.');
    journal.preflightChecks = { status: 'PASSED', localFilesCount: 193, cloudObjectsVerified: 13, referencesVerified: 31 };

    // ── PHASE 2: FRESH BACKUP & MIGRATION JOURNAL ───────────────────────────
    executionPhase = 'BACKUP';
    console.log('\n▶ [PHASE 2] Creating Fresh Pre-Execution Backup...');

    const backupPayload = {
      exportedAt: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      databaseName: mongoose.connection.name || 'rapidfix',
      collections: ['mechanics', 'servicerequests'],
      recordsExported: {
        mechanics: 1,
        servicerequests: liveSrsPre.length,
      },
      mechanicRecord: liveMechanicPre,
      serviceRequestRecords: liveSrsPre,
      referenceInventory: {
        totalReferencePoints: 31,
        mechanicKycReferences: liveMechanicPre.documents.map((d) => ({
          type: d.type,
          fileUrl: d.fileUrl,
          status: d.status,
        })),
        requestMediaReferences: liveSrsPre.map((r) => ({
          requestId: r._id.toString(),
          issuePhotos: r.issuePhotos,
          vehiclePlatePhoto: r.vehiclePlatePhoto,
        })),
      },
    };

    fs.writeFileSync(PRE_EXEC_BACKUP_PATH, JSON.stringify(backupPayload, null, 2), 'utf8');
    const backupRaw = fs.readFileSync(PRE_EXEC_BACKUP_PATH, 'utf8');
    const backupSha256 = crypto.createHash('sha256').update(backupRaw).digest('hex');
    console.log(`  ✓ Fresh pre-execution backup saved to: ${PRE_EXEC_BACKUP_PATH}`);
    console.log(`  ✓ Backup SHA-256 Checksum: ${backupSha256}`);

    journal.backupDetails = {
      path: PRE_EXEC_BACKUP_PATH,
      sha256: backupSha256,
      mechanicRecords: 1,
      serviceRequestRecords: liveSrsPre.length,
      referencePoints: 31,
    };
    fs.writeFileSync(JOURNAL_PATH, JSON.stringify(journal, null, 2), 'utf8');

    // ── PHASE 3 & 4: CONTROLLED MONGODB UPDATES WITH COMPARE-AND-SET ────────
    executionPhase = 'UPDATES';
    console.log('\n▶ [PHASE 3 & 4] Executing Controlled MongoDB Reference Updates...');

    // 4.1 Update Mechanic Record with Compare-and-Set
    const mechPlans = reconData.referencePlan.slice(0, 4);
    const mechUpdateFilter = {
      _id: liveMechanicPre._id,
      'documents.0.fileUrl': mechPlans[0].currentValue,
      'documents.1.fileUrl': mechPlans[1].currentValue,
      'documents.2.fileUrl': mechPlans[2].currentValue,
      'documents.3.fileUrl': mechPlans[3].currentValue,
    };
    const mechUpdateSet = {
      $set: {
        'documents.0.fileUrl': mechPlans[0].proposedValue,
        'documents.1.fileUrl': mechPlans[1].proposedValue,
        'documents.2.fileUrl': mechPlans[2].proposedValue,
        'documents.3.fileUrl': mechPlans[3].proposedValue,
      },
    };

    const mechUpdateRes = await Mechanic.updateOne(mechUpdateFilter, mechUpdateSet);
    if (mechUpdateRes.modifiedCount !== 1) {
      throw new Error(`Mechanic update failed or compare-and-set condition not met: ${JSON.stringify(mechUpdateRes)}`);
    }
    appliedUpdates.push({ model: 'Mechanic', id: liveMechanicPre._id, count: 4 });
    journal.updates.push({
      model: 'Mechanic',
      id: liveMechanicPre._id.toString(),
      modifiedFields: 4,
      status: 'SUCCESS',
    });
    console.log(`  ✓ Mechanic ${liveMechanicPre._id} updated: 4 KYC documents switched to storage://kyc/...`);

    // 4.2 Update 9 ServiceRequest Records with Compare-and-Set
    for (const srId of uniqueSrIds) {
      const srItems = srPlanItems.filter((p) => p.documentId === srId);
      const originalSr = liveSrsPre.find((s) => s._id.toString() === srId);

      const filter = {
        _id: originalSr._id,
        issuePhotos: originalSr.issuePhotos,
        vehiclePlatePhoto: originalSr.vehiclePlatePhoto,
      };

      const newIssuePhotos = [...originalSr.issuePhotos];
      let newVehiclePlate = originalSr.vehiclePlatePhoto;

      for (const item of srItems) {
        if (item.fieldPath.startsWith('issuePhotos[')) {
          const idx = parseInt(item.fieldPath.match(/\d+/)[0], 10);
          newIssuePhotos[idx] = item.proposedValue;
        } else if (item.fieldPath === 'vehiclePlatePhoto') {
          newVehiclePlate = item.proposedValue;
        }
      }

      const updateRes = await ServiceRequest.updateOne(filter, {
        $set: {
          issuePhotos: newIssuePhotos,
          vehiclePlatePhoto: newVehiclePlate,
        },
      });

      if (updateRes.modifiedCount !== 1) {
        throw new Error(`ServiceRequest ${srId} update failed or compare-and-set condition not met: ${JSON.stringify(updateRes)}`);
      }

      appliedUpdates.push({ model: 'ServiceRequest', id: originalSr._id, count: srItems.length });
      journal.updates.push({
        model: 'ServiceRequest',
        id: srId,
        modifiedFields: srItems.length,
        status: 'SUCCESS',
      });
      console.log(`  ✓ ServiceRequest ${srId} updated: ${srItems.length} media fields switched to storage://requests/...`);
    }

    // 4.3 Independent Database Read-Back Verification
    executionPhase = 'READ_BACK';
    console.log('\n▶ Verifying Database Read-Back for All 31 Reference Points...');

    const liveMechanicPost = await Mechanic.findById('6ae861483349b42677dceecd').lean();
    for (let i = 0; i < 4; i++) {
      const planItem = reconData.referencePlan[i];
      const actualVal = liveMechanicPost.documents[i].fileUrl;
      if (actualVal !== planItem.proposedValue) {
        throw new Error(`Read-back mismatch on Mechanic doc ${i}: expected=${planItem.proposedValue}, got=${actualVal}`);
      }
      journal.readBackResults.push({
        field: `Mechanic.documents[${i}].fileUrl`,
        value: actualVal,
        status: 'VERIFIED',
      });
    }

    const liveSrsPost = await ServiceRequest.find({ _id: { $in: uniqueSrIds } }).lean();
    for (const planItem of srPlanItems) {
      const liveSr = liveSrsPost.find((s) => s._id.toString() === planItem.documentId);
      let actualVal = null;
      if (planItem.fieldPath.startsWith('issuePhotos[')) {
        const idx = parseInt(planItem.fieldPath.match(/\d+/)[0], 10);
        actualVal = liveSr.issuePhotos[idx];
      } else if (planItem.fieldPath === 'vehiclePlatePhoto') {
        actualVal = liveSr.vehiclePlatePhoto;
      }

      if (actualVal !== planItem.proposedValue) {
        throw new Error(`Read-back mismatch on SR ${planItem.documentId} ${planItem.fieldPath}: expected=${planItem.proposedValue}, got=${actualVal}`);
      }
      journal.readBackResults.push({
        field: `ServiceRequest[${planItem.documentId}].${planItem.fieldPath}`,
        value: actualVal,
        status: 'VERIFIED',
      });
    }
    console.log('✓ Read-back verification complete: All 31 references verified as canonical storage:// URIs.');

    // ── PHASE 6: REAL APPLICATION RETRIEVAL VERIFICATION ────────────────────
    executionPhase = 'HTTP_VERIFICATION';
    console.log('\n▶ [PHASE 6] Real Authenticated Express HTTP Application Retrieval Tests...');

    const { secureUploadHandler } = require('../middleware/secureUploadMiddleware');
    const testApp = express();
    testApp.use(express.json());
    testApp.use('/uploads', secureUploadHandler);

    const testServer = http.createServer(testApp);
    await new Promise((resolve) => testServer.listen(0, resolve));
    const port = testServer.address().port;
    const baseUrl = `http://localhost:${port}`;
    console.log(`  ✓ Test Express server listening on dynamic port: ${port}`);

    // Clean up verification users from prior test runs
    await User.deleteMany({ phone: { $regex: /^\+91999990008/ } });
    await Mechanic.deleteMany({ phone: { $regex: /^\+91999990008/ } });

    const randSuffix = Math.floor(100 + Math.random() * 899);

    const owningMechToken = jwt.sign(
      { id: liveMechanicPost._id.toString(), role: 'mechanic', phone: liveMechanicPost.phone },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const testAdmin = await User.create({
      name: 'Stage D Admin Verifier',
      phone: `+91999990008${randSuffix}`,
      role: 'admin',
    });
    const adminToken = jwt.sign(
      { id: testAdmin._id.toString(), role: 'admin', phone: testAdmin.phone },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const unrelatedMechanic = await Mechanic.create({
      name: 'Stage D Unrelated Mechanic',
      phone: `+91999990008${randSuffix + 1}`,
      role: 'mechanic',
      firebaseUID: `mock-unrelated-stage-d-${randSuffix}`,
    });
    const unrelatedMechToken = jwt.sign(
      { id: unrelatedMechanic._id.toString(), role: 'mechanic', phone: unrelatedMechanic.phone },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const kycRelativePath = liveMechanicPost.documents[0].fileUrl.replace(/^storage:\/\//, '');

    // 6.1 Owning Mechanic Retrieves Own KYC Document (HTTP 200)
    console.log(`  - Test 6.1: Owning mechanic retrieves KYC (${kycRelativePath})...`);
    const ownerRes = await fetch(`${baseUrl}/uploads/${kycRelativePath}`, {
      headers: { Authorization: `Bearer ${owningMechToken}` },
    });
    console.log(`    Status: ${ownerRes.status} (Expected: 200)`);
    if (ownerRes.status !== 200) throw new Error(`HTTP retrieval failed: expected 200, got ${ownerRes.status}`);

    // 6.2 Authorized Admin Retrieves Mechanic KYC Document (HTTP 200)
    console.log(`  - Test 6.2: Authorized admin retrieves KYC (${kycRelativePath})...`);
    const adminRes = await fetch(`${baseUrl}/uploads/${kycRelativePath}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    console.log(`    Status: ${adminRes.status} (Expected: 200)`);
    if (adminRes.status !== 200) throw new Error(`HTTP retrieval failed: expected 200, got ${adminRes.status}`);

    // 6.3 Unrelated Mechanic Access Denied (HTTP 403)
    console.log(`  - Test 6.3: Unrelated mechanic attempts KYC access...`);
    const unauthMechRes = await fetch(`${baseUrl}/uploads/${kycRelativePath}`, {
      headers: { Authorization: `Bearer ${unrelatedMechToken}` },
    });
    console.log(`    Status: ${unauthMechRes.status} (Expected: 403)`);
    if (unauthMechRes.status !== 403) throw new Error(`HTTP security failed: expected 403, got ${unauthMechRes.status}`);

    // 6.4 Owning Customer Retrieves Request Media (HTTP 200)
    const cancelledSr = await ServiceRequest.findById('6ae865893349b42677dcefa6');
    const completedSr = await ServiceRequest.findById('6ae867ae3349b42677dcf314');

    const customerToken = jwt.sign(
      { id: cancelledSr.userId.toString(), role: 'user' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );
    const cancelledMediaRef = cancelledSr.vehiclePlatePhoto.replace(/^storage:\/\//, '');
    const completedMediaRef = completedSr.vehiclePlatePhoto.replace(/^storage:\/\//, '');

    console.log(`  - Test 6.4: Owning customer retrieves request media (${cancelledMediaRef})...`);
    const customerRes = await fetch(`${baseUrl}/uploads/${cancelledMediaRef}`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    console.log(`    Status: ${customerRes.status} (Expected: 200)`);
    if (customerRes.status !== 200) throw new Error(`HTTP retrieval failed: expected 200, got ${customerRes.status}`);

    // 6.5 Assigned Mechanic Retrieves Request Media (HTTP 200)
    console.log(`  - Test 6.5: Assigned mechanic retrieves request media (${completedMediaRef})...`);
    const assignedMechRes = await fetch(`${baseUrl}/uploads/${completedMediaRef}`, {
      headers: { Authorization: `Bearer ${owningMechToken}` },
    });
    console.log(`    Status: ${assignedMechRes.status} (Expected: 200)`);
    if (assignedMechRes.status !== 200) throw new Error(`HTTP retrieval failed: expected 200, got ${assignedMechRes.status}`);

    // 6.6 Unassigned Mechanic Blocked from Unassigned Request Media (HTTP 403)
    console.log(`  - Test 6.6: Unassigned mechanic attempts access to unassigned request media...`);
    const unassignedMechRes = await fetch(`${baseUrl}/uploads/${cancelledMediaRef}`, {
      headers: { Authorization: `Bearer ${owningMechToken}` },
    });
    console.log(`    Status: ${unassignedMechRes.status} (Expected: 403)`);
    if (unassignedMechRes.status !== 403) throw new Error(`HTTP security failed: expected 403, got ${unassignedMechRes.status}`);

    // 6.7 Other Customer Blocked from Request Media (HTTP 403)
    const otherCustomer = await User.create({
      name: 'Stage D Other Customer',
      phone: `+91999990008${randSuffix + 2}`,
      role: 'user',
    });
    const otherCustomerToken = jwt.sign(
      { id: otherCustomer._id.toString(), role: 'user', phone: otherCustomer.phone },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    console.log(`  - Test 6.7: Other customer attempts request media access...`);
    const otherCustRes = await fetch(`${baseUrl}/uploads/${completedMediaRef}`, {
      headers: { Authorization: `Bearer ${otherCustomerToken}` },
    });
    console.log(`    Status: ${otherCustRes.status} (Expected: 403)`);
    if (otherCustRes.status !== 403) throw new Error(`HTTP security failed: expected 403, got ${otherCustRes.status}`);

    // 6.8 Unauthenticated Access Rejected (HTTP 401)
    console.log(`  - Test 6.8: Anonymous request rejected...`);
    const anonRes = await fetch(`${baseUrl}/uploads/${completedMediaRef}`);
    console.log(`    Status: ${anonRes.status} (Expected: 401)`);
    if (anonRes.status !== 401) throw new Error(`HTTP security failed: expected 401, got ${anonRes.status}`);

    // 6.9 Query Parameter Token Rejection (HTTP 400)
    console.log(`  - Test 6.9: Query parameter token (?token=...) rejected...`);
    const queryTokenRes = await fetch(`${baseUrl}/uploads/${completedMediaRef}?token=${customerToken}`);
    console.log(`    Status: ${queryTokenRes.status} (Expected: 400)`);
    if (queryTokenRes.status !== 400) throw new Error(`HTTP security failed: expected 400, got ${queryTokenRes.status}`);

    // 6.10 Unmapped Local File Rejection by Default (HTTP 403)
    console.log(`  - Test 6.10: Unmapped file access on disk rejected by default...`);
    const orphanRes = await fetch(`${baseUrl}/uploads/aadhaar-6ab54a88f898072338245911-1792931044213.jpg`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    console.log(`    Status: ${orphanRes.status} (Expected: 403)`);
    if (orphanRes.status !== 403) throw new Error(`HTTP security failed: expected 403, got ${orphanRes.status}`);

    // Clean up temporary users
    await User.findByIdAndDelete(testAdmin._id);
    await User.findByIdAndDelete(otherCustomer._id);
    await Mechanic.findByIdAndDelete(unrelatedMechanic._id);

    if (testServer) {
      if (typeof testServer.closeAllConnections === 'function') {
        testServer.closeAllConnections();
      }
      await new Promise((resolve) => testServer.close(resolve));
    }
    console.log('✓ All 10 real authenticated HTTP retrieval & security checks PASSED.');

    journal.httpVerification = {
      owningMechanicKyc: 200,
      adminKyc: 200,
      unrelatedMechanicKyc: 403,
      owningCustomerMedia: 200,
      assignedMechanicMedia: 200,
      unassignedMechanicMedia: 403,
      otherCustomerMedia: 403,
      anonymousAccess: 401,
      queryStringToken: 400,
      unmappedFileDisk: 403,
      allPassed: true,
    };

    // ── PHASE 7: DATA PRESERVATION & INVENTORY ──────────────────────────────
    console.log('\n▶ [PHASE 7] Final Data Preservation Verification...');
    const localFilesFinal = fs.readdirSync(UPLOADS_DIR);
    console.log(`  - Local files in server/uploads: ${localFilesFinal.length} (Expected: 193)`);
    if (localFilesFinal.length !== 193) {
      throw new Error(`Data preservation failed: expected 193 local files, found ${localFilesFinal.length}`);
    }

    const [cloudFilesFinal] = await bucket.getFiles();
    console.log(`  - Firebase Storage objects in bucket: ${cloudFilesFinal.length} (Expected: 13)`);
    if (cloudFilesFinal.length !== 13) {
      throw new Error(`Cloud inventory mismatch: expected 13 objects, found ${cloudFilesFinal.length}`);
    }

    journal.finalPreservation = {
      localUploadFiles: localFilesFinal.length,
      firebaseStorageObjects: cloudFilesFinal.length,
      deletionsCount: 0,
      newUploadsCount: 0,
      preservedUnmappedFiles: 180,
    };

    journal.status = 'SUCCESS';
    journal.completedAt = new Date().toISOString();
    fs.writeFileSync(JOURNAL_PATH, JSON.stringify(journal, null, 2), 'utf8');

    console.log('\n========================================================================');
    console.log(' ★ STAGE D PHASE 4 MIGRATION EXECUTION: COMPLETE SUCCESS ★');
    console.log(' All 31 references updated and verified in MongoDB.');
    console.log(' Zero local files deleted (193 preserved).');
    console.log(' Zero new cloud uploads (13 existing objects reused).');
    console.log(' Migration journal written to: ' + JOURNAL_PATH);
    console.log('========================================================================\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('\n[MIGRATION FAILURE DETECTED]:', err.message);
    journal.status = 'FAILED';
    journal.error = { phase: executionPhase, message: err.message, stack: err.stack };

    // ── PHASE 5: AUTOMATIC FAILURE ROLLBACK ─────────────────────────────────
    if (appliedUpdates.length > 0) {
      console.log('\n▶ [AUTOMATIC ROLLBACK] Restoring database references from fresh pre-execution backup...');
      try {
        const backupRaw = fs.readFileSync(PRE_EXEC_BACKUP_PATH, 'utf8');
        const backup = JSON.parse(backupRaw);

        // Restore Mechanic
        await Mechanic.findByIdAndUpdate(backup.mechanicRecord._id, {
          $set: { documents: backup.mechanicRecord.documents },
        });
        console.log('  ✓ Restored Mechanic KYC documents to original /uploads/...');

        // Restore ServiceRequests
        for (const sr of backup.serviceRequestRecords) {
          await ServiceRequest.findByIdAndUpdate(sr._id, {
            $set: {
              issuePhotos: sr.issuePhotos,
              vehiclePlatePhoto: sr.vehiclePlatePhoto,
            },
          });
          console.log(`  ✓ Restored ServiceRequest ${sr._id} to original /uploads/...`);
        }

        journal.rollback = {
          executed: true,
          status: 'SUCCESS',
          restoredAt: new Date().toISOString(),
        };
        console.log('  ★ Automatic rollback completed successfully. All 31 references restored. ★\n');
      } catch (rollbackErr) {
        console.error('  CRITICAL ROLLBACK FAILURE:', rollbackErr.message);
        journal.rollback = {
          executed: true,
          status: 'FAILED',
          error: rollbackErr.message,
        };
      }
    } else {
      console.log('  No database updates were applied; no rollback needed.');
    }

    journal.completedAt = new Date().toISOString();
    fs.writeFileSync(JOURNAL_PATH, JSON.stringify(journal, null, 2), 'utf8');

    await mongoose.disconnect();
    process.exit(1);
  }
}

runControlledExecution().catch(console.error);

