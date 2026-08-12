// firebase-admin v12+ uses named exports instead of the old default export pattern
const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getMessaging } = require('firebase-admin/messaging');
const path = require('path');

// Load the service account key from the local JSON file
// This file is excluded from Git via .gitignore (*serviceAccount*.json)
const serviceAccountPath = path.resolve(__dirname, './serviceAccountKey.json');
const serviceAccount = require(serviceAccountPath);

// Only initialize if no Firebase app exists yet (prevents re-init on nodemon restarts)
if (getApps().length === 0) {
  initializeApp({
    credential: cert(serviceAccount),
    projectId: process.env.FIREBASE_PROJECT_ID,
  });
  console.log('Firebase Admin SDK initialized');
}

// Export auth and messaging services for use in controllers
module.exports = {
  auth: getAuth(),
  messaging: getMessaging(),
};
