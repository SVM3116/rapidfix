const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const { getStorageBucket } = require('../config/firebase-admin');

async function checkStorage() {
  const bucket = getStorageBucket();
  console.log(`Checking bucket: ${bucket.name}...`);
  const [files] = await bucket.getFiles();
  console.log(`Total objects in bucket: ${files.length}`);
  
  const kycFiles = files.filter(f => f.name.startsWith('kyc/'));
  const requestFiles = files.filter(f => f.name.startsWith('requests/'));
  const otherFiles = files.filter(f => !f.name.startsWith('kyc/') && !f.name.startsWith('requests/'));

  console.log(`- kyc/ prefix count: ${kycFiles.length}`);
  console.log(`- requests/ prefix count: ${requestFiles.length}`);
  console.log(`- other prefix count: ${otherFiles.length}`);

  for (const f of files) {
    console.log(`  * ${f.name} (${f.metadata.size} bytes)`);
  }
}

checkStorage().catch((err) => {
  console.error('Storage check failed:', err.message);
});
