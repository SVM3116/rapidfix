const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const UPLOADS_DIR = path.resolve(__dirname, '../uploads');
const inv = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../stage_d_inventory.json'), 'utf8'));

const referencedSet = new Set(inv.activeReferences.map(r => r.filename));
const allFiles = fs.readdirSync(UPLOADS_DIR);

const unmappedFiles = allFiles.filter(f => !referencedSet.has(f));
console.log(`Total files in server/uploads: ${allFiles.length}`);
console.log(`Referenced files count: ${referencedSet.size}`);
console.log(`Unmapped files count: ${unmappedFiles.length}`);

let totalUnmappedBytes = 0;
const unmappedHashes = [];

for (const f of unmappedFiles) {
  const filePath = path.join(UPLOADS_DIR, f);
  const buf = fs.readFileSync(filePath);
  totalUnmappedBytes += buf.length;
  unmappedHashes.push(crypto.createHash('sha256').update(buf).digest('hex'));
}

const combinedUnmappedHash = crypto.createHash('sha256').update(unmappedHashes.sort().join('')).digest('hex');

console.log(`Total bytes across 180 unmapped files: ${totalUnmappedBytes} bytes (${(totalUnmappedBytes / 1024 / 1024).toFixed(2)} MB)`);
console.log(`Deterministic composite hash of 180 unmapped files: ${combinedUnmappedHash}`);

