const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');

async function restorePreMigration() {
  console.log('Restoring pre-migration documents to MongoDB...');
  await mongoose.connect(process.env.MONGODB_URI);
  const Mechanic = require('../models/Mechanic');
  const ServiceRequest = require('../models/ServiceRequest');

  const backupPath = path.resolve(__dirname, '../backups/stage_d_pre_migration_backup.json');
  const backup = JSON.parse(fs.readFileSync(backupPath, 'utf8'));

  // Restore Mechanic
  const m = backup.mechanicRecord;
  await Mechanic.findByIdAndUpdate(m._id, {
    $set: { documents: m.documents }
  });
  console.log('✓ Restored Mechanic KYC documents to original /uploads/...');

  // Restore ServiceRequests
  for (const sr of backup.serviceRequestRecords) {
    await ServiceRequest.findByIdAndUpdate(sr._id, {
      $set: {
        issuePhotos: sr.issuePhotos,
        vehiclePlatePhoto: sr.vehiclePlatePhoto,
      }
    });
    console.log(`✓ Restored ServiceRequest ${sr._id} to original /uploads/...`);
  }

  await mongoose.disconnect();
  console.log('✓ All 31 references restored to original state.');
}

restorePreMigration().catch((err) => {
  console.error(err);
  process.exit(1);
});

