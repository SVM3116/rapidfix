/**
 * ============================================================================
 * FILE: server/scripts/backup_stage_d.js
 * ============================================================================
 *
 * RAPIDFIX DAY 52 — STAGE D: MONGODB AFFECTED RECORDS BACKUP
 *
 * Exports full document snapshots of:
 * - 1 Mechanic record (Manoj Kumar V: 6ae861483349b42677dceecd)
 * - 9 ServiceRequest records
 *
 * Saves to server/backups/stage_d_pre_migration_backup.json and verifies
 * readability, schema validity, and exact original reference counts.
 * ============================================================================
 */

const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');

const BACKUP_DIR = path.resolve(__dirname, '../backups');

async function createBackup() {
  console.log('========================================================================');
  console.log(' RAPIDFIX DAY 52 — STAGE D BACKUP EXECUTION');
  console.log('========================================================================');

  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✓ Connected to MongoDB Atlas');

  const Mechanic = require('../models/Mechanic');
  const ServiceRequest = require('../models/ServiceRequest');

  // Query affected records
  const mechanic = await Mechanic.findById('6ae861483349b42677dceecd').lean();
  if (!mechanic) throw new Error('Mechanic record 6ae861483349b42677dceecd not found.');

  const requestIds = [
    '6ae865893349b42677dcefa6',
    '6ae865f43349b42677dcf0d7',
    '6ae8664a3349b42677dcf160',
    '6ae867453349b42677dcf239',
    '6ae867773349b42677dcf2b0',
    '6ae867ae3349b42677dcf314',
    '6aead17f17cd05c1a7a7ec13',
    '6aead1ae17cd05c1a7a7eed1',
    '6aead20017cd05c1a7a7ef0d',
  ];

  const serviceRequests = await ServiceRequest.find({ _id: { $in: requestIds } }).lean();
  if (serviceRequests.length !== requestIds.length) {
    throw new Error(`Expected ${requestIds.length} ServiceRequests, found ${serviceRequests.length}`);
  }

  console.log(`✓ Retrieved 1 Mechanic record and ${serviceRequests.length} ServiceRequest records`);

  const backupPayload = {
    exportedAt: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    databaseName: mongoose.connection.name || 'rapidfix',
    collections: ['mechanics', 'servicerequests'],
    recordsExported: {
      mechanics: 1,
      servicerequests: serviceRequests.length,
    },
    mechanicRecord: mechanic,
    serviceRequestRecords: serviceRequests,
    recordCounts: {
      mechanics: 1,
      serviceRequests: serviceRequests.length,
    },
    referenceInventory: {
      totalReferencePoints: 31,
      mechanicKycReferences: mechanic.documents.map((d) => ({
        type: d.type,
        fileUrl: d.fileUrl,
        status: d.status,
      })),
      requestMediaReferences: serviceRequests.map((r) => ({
        requestId: r._id.toString(),
        issuePhotos: r.issuePhotos,
        vehiclePlatePhoto: r.vehiclePlatePhoto,
      })),
    },
  };

  const backupFilePath = path.join(BACKUP_DIR, 'stage_d_pre_migration_backup.json');
  fs.writeFileSync(backupFilePath, JSON.stringify(backupPayload, null, 2), 'utf8');
  console.log(`✓ Backup successfully written to: ${backupFilePath}`);

  // Verification step: Read backup file back and assert integrity
  const crypto = require('crypto');
  const readBackRaw = fs.readFileSync(backupFilePath, 'utf8');
  const readBackJson = JSON.parse(readBackRaw);

  const backupSha256 = crypto.createHash('sha256').update(readBackRaw).digest('hex');
  console.log(`✓ Backup SHA-256 Checksum: ${backupSha256}`);

  if (
    !readBackJson.mechanicRecord ||
    readBackJson.serviceRequestRecords.length !== 9 ||
    readBackJson.referenceInventory.mechanicKycReferences.length !== 4 ||
    readBackJson.referenceInventory.totalReferencePoints !== 31
  ) {
    throw new Error('Backup verification failed: Record counts or structure invalid.');
  }

  // Live MongoDB Comparison: Ensure exported references match live MongoDB exactly
  const liveMechanic = await Mechanic.findById('6ae861483349b42677dceecd').lean();
  let verifiedRefPoints = 0;
  for (let i = 0; i < liveMechanic.documents.length; i++) {
    const liveDoc = liveMechanic.documents[i];
    const backupDoc = readBackJson.mechanicRecord.documents[i];
    if (liveDoc.fileUrl !== backupDoc.fileUrl) {
      throw new Error(`Mechanic document ${i} mismatch: live=${liveDoc.fileUrl}, backup=${backupDoc.fileUrl}`);
    }
    if (!liveDoc.fileUrl.startsWith('/uploads/')) {
      throw new Error(`Mechanic document ${i} is not original /uploads/ path: ${liveDoc.fileUrl}`);
    }
    verifiedRefPoints++;
  }

  for (const liveSr of await ServiceRequest.find({ _id: { $in: requestIds } }).lean()) {
    const backupSr = readBackJson.serviceRequestRecords.find((r) => r._id.toString() === liveSr._id.toString());
    if (!backupSr) throw new Error(`ServiceRequest ${liveSr._id} missing in backup!`);

    for (let i = 0; i < (liveSr.issuePhotos || []).length; i++) {
      if (liveSr.issuePhotos[i] !== backupSr.issuePhotos[i]) {
        throw new Error(`SR ${liveSr._id} issuePhotos[${i}] mismatch: live=${liveSr.issuePhotos[i]}, backup=${backupSr.issuePhotos[i]}`);
      }
      if (!liveSr.issuePhotos[i].startsWith('/uploads/')) {
        throw new Error(`SR ${liveSr._id} issuePhotos[${i}] not original /uploads/: ${liveSr.issuePhotos[i]}`);
      }
      verifiedRefPoints++;
    }

    if (liveSr.vehiclePlatePhoto) {
      if (liveSr.vehiclePlatePhoto !== backupSr.vehiclePlatePhoto) {
        throw new Error(`SR ${liveSr._id} vehiclePlatePhoto mismatch: live=${liveSr.vehiclePlatePhoto}, backup=${backupSr.vehiclePlatePhoto}`);
      }
      if (!liveSr.vehiclePlatePhoto.startsWith('/uploads/')) {
        throw new Error(`SR ${liveSr._id} vehiclePlatePhoto not original /uploads/: ${liveSr.vehiclePlatePhoto}`);
      }
      verifiedRefPoints++;
    }
  }

  if (verifiedRefPoints !== 31) {
    throw new Error(`Expected 31 verified reference points, got ${verifiedRefPoints}`);
  }

  console.log(`✓ Live MongoDB comparison passed: All ${verifiedRefPoints} / 31 reference points match bit-for-bit with original /uploads/ paths.`);
  console.log('✓ Backup verification passed: Readable, valid JSON, 100% record integrity.');
  console.log('========================================================================\n');

  await mongoose.disconnect();
}

createBackup().catch((err) => {
  console.error('[BACKUP FAILED]:', err);
  process.exit(1);
});

