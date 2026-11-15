const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const { getStorageBucket } = require('../config/firebase-admin');

async function inspectStorageMetadata() {
  const bucket = getStorageBucket();
  console.log(`Querying metadata for bucket: ${bucket.name}...`);
  const [files] = await bucket.getFiles();

  const inventoryPath = path.resolve(__dirname, '../stage_d_inventory.json');
  const inventory = fs.existsSync(inventoryPath) ? JSON.parse(fs.readFileSync(inventoryPath, 'utf8')) : null;

  const resultsPath = path.resolve(__dirname, '../stage_d_migration_results.json');
  const results = fs.existsSync(resultsPath) ? JSON.parse(fs.readFileSync(resultsPath, 'utf8')) : null;

  const objects = [];

  for (const f of files) {
    const [metadata] = await f.getMetadata();
    
    // Check if this matches anything in migration results
    let matchedResult = null;
    if (results && results.results) {
      matchedResult = results.results.find(r => r.cloudRef === `storage://${f.name}`);
    }

    objects.push({
      name: f.name,
      folder: f.name.includes('/') ? f.name.split('/')[0] : 'root',
      size: parseInt(metadata.size, 10),
      contentType: metadata.contentType,
      timeCreated: metadata.timeCreated,
      updated: metadata.updated,
      md5Hash: metadata.md5Hash,
      crc32c: metadata.crc32c,
      etag: metadata.etag,
      correspondsToLocalCandidate: matchedResult ? matchedResult.filename : 'Unknown / Not matched',
      localCandidateSha256: matchedResult ? matchedResult.sha256 : null,
      matchesStageDUuidPattern: /^(kyc|requests)\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|png|jpg|jpeg|webp)$/.test(f.name),
    });
  }

  console.log(`Total objects found: ${objects.length}`);
  console.table(objects.map(o => ({
    Name: o.name,
    Size: o.size,
    Created: o.timeCreated,
    UUID_Valid: o.matchesStageDUuidPattern ? 'YES' : 'NO',
    Local_Match: o.correspondsToLocalCandidate.substring(0, 30) + '...',
  })));

  const outPath = path.resolve(__dirname, '../stage_d_storage_metadata_audit.json');
  fs.writeFileSync(outPath, JSON.stringify({ auditedAt: new Date().toISOString(), bucket: bucket.name, count: objects.length, objects }, null, 2), 'utf8');
  console.log(`Metadata audit saved to: ${outPath}`);
}

inspectStorageMetadata().catch(console.error);

