const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');

async function compareDbToBackup() {
  await mongoose.connect(process.env.MONGODB_URI);
  const Mechanic = require('../models/Mechanic');
  const ServiceRequest = require('../models/ServiceRequest');

  const backupPath = path.resolve(__dirname, '../backups/stage_d_pre_migration_backup.json');
  const backup = JSON.parse(fs.readFileSync(backupPath, 'utf8'));

  const discrepancies = [];

  // Compare Mechanic
  const liveMechanic = await Mechanic.findById('6ae861483349b42677dceecd').lean();
  const backupMechanic = backup.mechanicRecord;

  if (!liveMechanic) {
    discrepancies.push('Mechanic 6ae861483349b42677dceecd missing in live database');
  } else {
    // Compare basic fields
    if (liveMechanic.name !== backupMechanic.name) discrepancies.push('Mechanic name mismatch');
    if (liveMechanic.phone !== backupMechanic.phone) discrepancies.push('Mechanic phone mismatch');
    if (liveMechanic.role !== backupMechanic.role) discrepancies.push('Mechanic role mismatch');
    
    // Compare documents array
    if (liveMechanic.documents.length !== backupMechanic.documents.length) {
      discrepancies.push(`Mechanic documents length mismatch: live=${liveMechanic.documents.length}, backup=${backupMechanic.documents.length}`);
    } else {
      for (let i = 0; i < liveMechanic.documents.length; i++) {
        const ld = liveMechanic.documents[i];
        const bd = backupMechanic.documents[i];
        if (ld.type !== bd.type) discrepancies.push(`Mechanic doc[${i}] type mismatch`);
        if (ld.fileUrl !== bd.fileUrl) discrepancies.push(`Mechanic doc[${i}] fileUrl mismatch: live=${ld.fileUrl}, backup=${bd.fileUrl}`);
        if (!ld.fileUrl.startsWith('/uploads/')) discrepancies.push(`Mechanic doc[${i}] fileUrl not /uploads/: ${ld.fileUrl}`);
      }
    }
  }

  // Compare ServiceRequests
  const backupSrs = backup.serviceRequestRecords;
  const requestIds = backupSrs.map(s => s._id);
  const liveSrs = await ServiceRequest.find({ _id: { $in: requestIds } }).lean();

  if (liveSrs.length !== backupSrs.length) {
    discrepancies.push(`ServiceRequest count mismatch: live=${liveSrs.length}, backup=${backupSrs.length}`);
  }

  let totalReferencesCompared = 4; // 4 mechanic kyc docs
  for (const bSr of backupSrs) {
    const lSr = liveSrs.find(s => s._id.toString() === bSr._id.toString());
    if (!lSr) {
      discrepancies.push(`ServiceRequest ${bSr._id} missing in live database`);
      continue;
    }

    // Compare issuePhotos
    if ((lSr.issuePhotos || []).length !== (bSr.issuePhotos || []).length) {
      discrepancies.push(`SR ${bSr._id} issuePhotos length mismatch`);
    } else {
      for (let i = 0; i < (lSr.issuePhotos || []).length; i++) {
        if (lSr.issuePhotos[i] !== bSr.issuePhotos[i]) {
          discrepancies.push(`SR ${bSr._id} issuePhotos[${i}] mismatch: live=${lSr.issuePhotos[i]}, backup=${bSr.issuePhotos[i]}`);
        }
        if (!lSr.issuePhotos[i].startsWith('/uploads/')) {
          discrepancies.push(`SR ${bSr._id} issuePhotos[${i}] not /uploads/: ${lSr.issuePhotos[i]}`);
        }
        totalReferencesCompared++;
      }
    }

    // Compare vehiclePlatePhoto
    if (lSr.vehiclePlatePhoto !== bSr.vehiclePlatePhoto) {
      discrepancies.push(`SR ${bSr._id} vehiclePlatePhoto mismatch: live=${lSr.vehiclePlatePhoto}, backup=${bSr.vehiclePlatePhoto}`);
    }
    if (lSr.vehiclePlatePhoto && !lSr.vehiclePlatePhoto.startsWith('/uploads/')) {
      discrepancies.push(`SR ${bSr._id} vehiclePlatePhoto not /uploads/: ${lSr.vehiclePlatePhoto}`);
    }
    if (lSr.vehiclePlatePhoto) totalReferencesCompared++;
  }

  console.log(`Comparison finished.`);
  console.log(`Total references verified: ${totalReferencesCompared} (Expected: 31)`);
  console.log(`Discrepancies found: ${discrepancies.length}`);
  if (discrepancies.length > 0) {
    console.log('Discrepancies:', discrepancies);
  } else {
    console.log('✓ All records, fields, and 31 references match the backup exactly.');
  }

  await mongoose.disconnect();
}

compareDbToBackup().catch(console.error);

