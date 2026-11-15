# RapidFix Local Development & Testing Guide

This guide describes how to configure, run, and test RapidFix on a local development machine.

---

## 1. Prerequisites

- **Node.js:** v20.x or higher (Node v24 supported)
- **MongoDB:** Local MongoDB Community Server (`mongodb://127.0.0.1:27017/rapidfix`) or MongoDB Atlas URI
- **Package Manager:** `npm` (v10+)
- **Git:** Version 2.40+

---

## 2. Environment Setup

### Backend Environment (`server/.env`)
Copy `.env.example` at the repository root:
```bash
cp .env.example .env
```
Key variables:
```ini
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/rapidfix
JWT_SECRET=your_development_jwt_secret_here
CLIENT_URL=http://localhost:5173

# Firebase Cloud Storage (Dual-Mode Engine)
FIREBASE_PROJECT_ID=rapidfix-efafd
FIREBASE_STORAGE_BUCKET=rapidfix-efafd.firebasestorage.app
```

> [!NOTE]
> The active Firebase Admin SDK credentials file `server/config/serviceAccountKey.json` is excluded from Git via `.gitignore`. In development without cloud keys, the storage service automatically falls back to local uploads (`server/uploads/`).

### Frontend Environment (`client/.env`)
Create `client/.env`:
```ini
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
VITE_FIREBASE_PROJECT_ID=rapidfix-efafd
VITE_FIREBASE_STORAGE_BUCKET=rapidfix-efafd.firebasestorage.app
```

---

## 3. Installation & Local Execution

### Install Dependencies
```bash
# In client/
cd client
npm install

# In server/
cd ../server
npm install
```

### Run Backend Development Server
```bash
cd server
npm run dev
# Server listens on http://localhost:5000
```

### Run Frontend Development Server
```bash
cd client
npm run dev
# Vite runs on http://localhost:5173
```

---

## 4. Automated Testing

### Backend Unit & Integration Tests (Jest)
RapidFix contains 229 automated tests across 9 test suites covering authentication, mechanics, requests, ratings, role-based access control, secure uploads, and storage service operations:
```bash
cd server
npm test
```

To run in serial mode with leak detection:
```bash
npm test -- --runInBand --detectOpenHandles --forceExit
```

### Frontend Linting
```bash
cd client
npm run lint
```

### Frontend Production Build
```bash
cd client
npm run build
```

### Playwright E2E Tests
Playwright tests are configured with dual local web servers (backend on 5001, frontend on 8081):
```bash
cd client
$env:TEST_MONGODB_URI="mongodb://127.0.0.1:27017/rapidfix_test_e2e"
$env:TEST_ADMIN_EMAIL="admin_e2e@rapidfix.com"
$env:TEST_ADMIN_PASSWORD="SecureTestPassword123!"
npx playwright test
```
