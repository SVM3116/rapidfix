// firebase-admin v12+ uses named exports instead of the old default export pattern
const { initializeApp, getApps, cert, applicationDefault } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getMessaging } = require('firebase-admin/messaging');
const { getStorage } = require('firebase-admin/storage');
const path = require('path');
const fs = require('fs');

const DEFAULT_PROJECT_ID = 'rapidfix-efafd';
const DEFAULT_STORAGE_BUCKET = 'rapidfix-efafd.firebasestorage.app';

/**
 * Deterministically resolves the Firebase Admin credential source.
 *
 * Priority order:
 * 1. Google Cloud Run Runtime / Explicit ADC:
 *    When K_SERVICE or GOOGLE_APPLICATION_CREDENTIALS is set, Google Application Default
 *    Credentials (ADC) are strictly prioritized to ensure cloud service identities govern
 *    authentication and prevent accidental file-based override in production container revisions.
 * 2. Local serviceAccountKey.json file:
 *    Primary local development authentication mechanism when running on developer workstations.
 * 3. Environment Variables (FIREBASE_CLIENT_EMAIL & FIREBASE_PRIVATE_KEY):
 *    For automated testing or explicit CI pipelines. Validates that both variables are present;
 *    partial configuration throws an explicit configuration error.
 * 4. Production Fallback:
 *    When NODE_ENV === 'production' and no file is present, defaults to applicationDefault().
 *
 * @param {string} targetProjectId - Default project identifier to bind to
 * @returns {{ credential: any, projectId: string, source: string }}
 */
function resolveCredential(targetProjectId) {
  const serviceAccountPath = path.resolve(__dirname, './serviceAccountKey.json');

  // Priority 1: Google Cloud Run runtime identity (K_SERVICE) or explicit ADC
  if (process.env.K_SERVICE || process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    return {
      credential: applicationDefault(),
      projectId: targetProjectId,
      source: 'application_default_credentials',
    };
  }

  // Priority 2: Local serviceAccountKey.json on disk (Primary local development)
  if (fs.existsSync(serviceAccountPath)) {
    try {
      const sa = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
      return {
        credential: cert(sa),
        projectId: sa.project_id || targetProjectId,
        source: 'local_file',
      };
    } catch (err) {
      throw new Error(`Firebase Admin configuration error: Failed to parse ${serviceAccountPath}: ${err.message}`);
    }
  }

  // Priority 3: Explicit Environment Variables
  const hasClientEmail = typeof process.env.FIREBASE_CLIENT_EMAIL === 'string' && process.env.FIREBASE_CLIENT_EMAIL.trim().length > 0;
  const hasPrivateKey = typeof process.env.FIREBASE_PRIVATE_KEY === 'string' && process.env.FIREBASE_PRIVATE_KEY.trim().length > 0;

  if (hasClientEmail && hasPrivateKey) {
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL.trim();
    const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY;
    const formattedPrivateKey = rawPrivateKey.includes('\\n')
      ? rawPrivateKey.replace(/\\n/g, '\n')
      : rawPrivateKey;

    return {
      credential: cert({
        projectId: targetProjectId,
        clientEmail,
        privateKey: formattedPrivateKey,
      }),
      projectId: targetProjectId,
      source: 'environment_variables',
    };
  }

  if (hasClientEmail || hasPrivateKey) {
    throw new Error(
      'Firebase Admin configuration error: Incomplete environment credentials. ' +
      'Both FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY must be provided.'
    );
  }

  // Priority 4: Production fallback to ADC when deployed without file
  if (process.env.NODE_ENV === 'production') {
    return {
      credential: applicationDefault(),
      projectId: targetProjectId,
      source: 'application_default_credentials',
    };
  }

  // No valid credential source
  throw new Error(
    'Firebase Admin configuration error: No valid credentials found. ' +
    'Provide server/config/serviceAccountKey.json for local development, ' +
    'set FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY environment variables, ' +
    'or configure Google Application Default Credentials (ADC) for cloud deployment.'
  );
}

const configuredProjectId = process.env.FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID;
const resolved = resolveCredential(configuredProjectId);
const activeProjectId = resolved.projectId || configuredProjectId;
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

const defaultBucketName = rawBucketName ? validateStorageConfig(rawBucketName, activeProjectId) : DEFAULT_STORAGE_BUCKET;

// Only initialize if no Firebase app exists yet (prevents re-init on nodemon restarts)
let app;
if (getApps().length === 0) {
  app = initializeApp({
    credential: resolved.credential,
    projectId: activeProjectId,
    storageBucket: defaultBucketName,
  });
  console.log(`Firebase Admin SDK initialized using ${resolved.source} (project: ${activeProjectId})`);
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
  resolveCredential,
};
