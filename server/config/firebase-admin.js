// firebase-admin v12+ uses named exports instead of the old default export pattern
const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getMessaging } = require('firebase-admin/messaging');
const { getStorage } = require('firebase-admin/storage');
const path = require('path');

// Load the service account key from the local JSON file
// This file is excluded from Git via .gitignore (*serviceAccount*.json)
const serviceAccountPath = path.resolve(__dirname, './serviceAccountKey.json');
const serviceAccount = require(serviceAccountPath);

const activeProjectId = process.env.FIREBASE_PROJECT_ID || serviceAccount.project_id || 'rapidfix-efafd';
const rawBucketName = process.env.FIREBASE_STORAGE_BUCKET || process.env.VITE_FIREBASE_STORAGE_BUCKET;

/**
 * Validates that the configured storage bucket belongs to the active Firebase project
 */
function validateStorageConfig(bucketName, projectId) {
  if (!bucketName || typeof bucketName !== 'string' || !bucketName.trim()) {
    throw new Error('Firebase Storage configuration error: Storage bucket name is missing.');
  }
  const cleanBucket = bucketName.trim();
  if (!projectId || typeof projectId !== 'string' || !projectId.trim()) {
    throw new Error('Firebase Storage configuration error: Firebase Project ID is missing.');
  }
  const cleanProject = projectId.trim();
  if (!cleanBucket.includes(cleanProject)) {
    throw new Error(
      `Firebase Storage configuration mismatch: Bucket "${cleanBucket}" does not belong to active project "${cleanProject}".`
    );
  }
  return cleanBucket;
}

const defaultBucketName = rawBucketName ? validateStorageConfig(rawBucketName, activeProjectId) : 'rapidfix-efafd.firebasestorage.app';

// Only initialize if no Firebase app exists yet (prevents re-init on nodemon restarts)
let app;
if (getApps().length === 0) {
  app = initializeApp({
    credential: cert(serviceAccount),
    projectId: activeProjectId,
    storageBucket: defaultBucketName,
  });
  console.log('Firebase Admin SDK initialized');
} else {
  app = getApps()[0];
}

/**
 * Retrieves a Google Cloud Storage bucket instance managed by Firebase Admin
 */
const getStorageBucket = (customBucketName) => {
  const targetBucket = customBucketName || defaultBucketName;
  const validated = validateStorageConfig(targetBucket, activeProjectId);
  return getStorage(app).bucket(validated);
};

// Export auth, messaging, and storage services for use across backend
module.exports = {
  app,
  auth: getAuth(app),
  messaging: getMessaging(app),
  storage: getStorage(app),
  getStorageBucket,
  validateStorageConfig,
  activeProjectId,
  defaultBucketName,
};
