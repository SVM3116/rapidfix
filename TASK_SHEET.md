# RapidFix — Day-Wise Task Sheet
## Phase-II Implementation Plan (11 August – 31 October 2026)

> **Status Legend:**
> - `[x]` Completed
> - `[ ]` Pending
> - `[-]` Skipped / Moved

---

## SPRINT 1 — Foundation & Setup (Week 1: 11–16 Aug)

### Day 1 — Monday, 11 August 2026
**Focus: External Service Setup**
- [x] Inspect project root and existing documentation
- [x] Create MongoDB Atlas account
- [x] Deploy M0 free-tier cluster ("Rapidfix", Google Cloud, Mumbai)
- [x] Configure database user and network access (local IP + 0.0.0.0/0)
- [x] Obtain MongoDB connection string
- [x] Create MSG91 SMS gateway account
- [x] Generate MSG91 Auth Key ("RapidFix", IP Security OFF)
- [x] Save all credentials securely offline
- [x] Create SESSION_NOTES.md

---

### Day 2 — Tuesday, 12 August 2026
**Focus: Frontend Initialisation & Environment Setup**
- [x] Verify Node.js (v24.13.1) and npm (v11.8.0)
- [x] Create project folder structure (client/ and server/)
- [x] Initialise Vite + React 18 project in client/
- [x] Verify dev server at http://localhost:5173/
- [x] Install frontend dependencies:
  - [x] react-router-dom
  - [x] axios
  - [x] socket.io-client
  - [x] idb
  - [x] firebase
- [x] Create .gitignore (node_modules, .env, build, docs)
- [x] Create .env with real credentials
- [x] Create .env.example with placeholder values
- [x] Fix .env issues (MongoDB URI database name, JWT_SECRET)
- [x] Initialise Git repository
- [x] Make initial commit (2620c7e)
- [x] Update SESSION_NOTES.md

---

### Day 3 — Wednesday, 12 August 2026 *(Guide Review Day)*
**Focus: Node.js + Express Backend + MongoDB Connection**
- [x] Run npm init -y in server/
- [x] Update package.json (name, author, scripts)
- [x] Install backend dependencies:
  - [x] express
  - [x] mongoose
  - [x] cors
  - [x] dotenv
  - [x] bcryptjs
  - [x] jsonwebtoken
  - [x] socket.io
  - [x] multer
  - [x] helmet
  - [x] morgan
  - [x] nodemon (devDependency)
- [x] Create backend folder structure (config/, models/, routes/, controllers/, middleware/)
- [x] Create server/config/db.js (MongoDB Atlas connection with DNS fix)
- [x] Create server/server.js (Express + Socket.IO + all middleware)
- [x] Resolve MongoDB SRV DNS issue (switched to standard connection string)
- [x] Verify MongoDB Connected in terminal
- [x] Test health check: GET http://localhost:5000/api/health → 200 OK
- [x] Update .gitignore (Firebase keys, Python scripts, uploads/, coverage/)
- [x] Update .env.example (standard MongoDB URI format)
- [x] Commit and push all work to GitHub (github.com/SVM3116/rapidfix)
- [x] Update PROJECT_REPORT.md and SESSION_NOTES.md
- [x] Append Day 3 to Project Diary

---

### Day 4 — Thursday, 14 August 2026
**Focus: Firebase Project Setup + Backend Middleware**
- [x] Create Firebase project (rapidfix-1e837, Spark plan, console.firebase.google.com)
- [x] Enable Firebase Phone Authentication (test number: +91 79754 64020 / OTP: 123456)
- [x] Firebase Storage — DEFERRED to Day 52 (requires Blaze paid plan; using local Multer storage during development)
- [x] FCM — auto-included in every Firebase project, no separate setup needed
- [x] Register Firebase Web App (rapidfix-web) — obtained firebaseConfig object
- [x] Generate Firebase Admin SDK Service Account Key (.json) → saved as server/config/serviceAccountKey.json
- [x] Add Firebase config values to .env (15 total env vars: VITE_FIREBASE_* + FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL)
- [x] Install firebase-admin npm package
- [x] Create server/config/firebase-admin.js (using firebase-admin v12+ named exports API)
- [x] Create server/middleware/authMiddleware.js (JWT protect + authorize by role)
- [x] Create server/middleware/errorHandler.js (notFound + global errorHandler)
- [x] Create server/middleware/uploadMiddleware.js (Multer → local server/uploads/ for development)
- [x] Update server.js — Firebase Admin init + new middleware registered
- [x] Verify all systems: Firebase initialized, MongoDB connected, 15 env vars loaded
- [x] Commit and push to GitHub (2fb8b9d)
- [x] Update SESSION_NOTES.md and TASK_SHEET.md
- [x] Append Day 4 to Project Diary

---

### Day 5 — Friday, 15 August 2026 *(Independence Day — Optional)*
**Focus: User & Mechanic MongoDB Models**
- [x] Create server/models/User.js (phone, role, vehicles[], savedLocations[], firebaseUID)
- [x] Create server/models/Mechanic.js (skills[], documents[], verification, trustScore, fcmToken, earnings)
- [x] Create server/models/ServiceRequest.js (status lifecycle, arrivalOTP, fareBreakdown, vehicleSnapshot, broadcast tracking)
- [x] Create server/models/TrustScore.js (5-dimension rating, system metrics, static recalculate method)
- [x] Add geospatial 2dsphere index to Mechanic model (currentLocation)
- [x] Add 2dsphere index to ServiceRequest model (userLocation)
- [x] Test model creation — all 4 models load, MongoDB connected (18/41/38/22 fields)
- [x] Commit and push to GitHub
- [x] Update Session Notes and append to Diary

---

## SPRINT 2 — Authentication & Core APIs (Week 2–3: 18 Aug – 1 Sep)

### Day 6 — Monday, 18 August 2026
**Focus: Authentication Routes (Firebase OTP + JWT)**
- [x] Create server/controllers/authController.js (verifyOtp, getMe, refreshToken, logout)
- [x] Create server/routes/authRoutes.js (1 public + 3 protected routes)
- [x] Implement POST /api/auth/verify-otp (verify Firebase token → issue JWT)
- [x] Implement GET /api/auth/me (return current user profile)
- [x] Implement POST /api/auth/refresh (refresh JWT)
- [x] Implement POST /api/auth/logout (clear FCM token)
- [x] Register auth routes in server.js
- [x] Fix duplicate index warnings in User.js and Mechanic.js (unique:true already creates index)
- [x] Test routes — GET /api/auth/me returns 401, POST /api/auth/verify-otp returns 400 (correct)
- [x] Commit and push

---

### Day 7 — Tuesday, 19 August 2026
**Focus: Mechanic Registration API**
- [x] Create server/controllers/mechanicController.js (register function)
- [x] Create server/routes/mechanicRoutes.js (POST /register with protect + uploadMechanicDocs middleware)
- [x] Implement POST /api/mechanics/register (with Multer file upload)
- [x] Save documents locally via Multer to server/uploads/ (Firebase Storage deferred to Day 52)
- [x] Save mechanic record to MongoDB (verificationStatus: pending)
- [x] Register mechanic routes in server.js
- [x] Test route — returns 401 without JWT (correct)
- [x] Commit and push

---

### Day 8 — Wednesday, 19 August 2026 *(Guide Review Day)*
**Focus: Mechanic Nearby Search API**
- [x] Implement GET /api/mechanics/nearby (MongoDB $near geospatial query)
- [x] Filter by: verificationStatus approved, isVerified true, isOnline true, isOnDuty false
- [x] Sort results by distance (automatic with $near) and trustScore
- [x] Return mechanic list with distance (Haversine formula) and search metadata
- [x] Optional skill filter via query param
- [x] Input validation (lat/lng required, coordinate ranges, radius cap at 50km)
- [x] Graceful error handling for missing 2dsphere index
- [x] Test: no JWT → 401, no params → 400, valid query → 200 (0 results — correct, no approved mechanics yet)
- [x] Commit and push

---

### Day 9 — Thursday, 20 August 2026
**Focus: Service Request APIs**
- [x] Create server/controllers/requestController.js
- [x] Create server/routes/requestRoutes.js
- [x] Implement POST /api/requests (create new service request)
- [x] Trigger SMS via MSG91 to top 3 nearby mechanics on new request (dispatch tracking)
- [x] Implement GET /api/requests/:id (get request details)
- [x] Implement PATCH /api/requests/:id/status (update status & verify arrival OTP)
- [x] Implement GET /api/requests/active (restore tracking screen on reload)
- [x] Register request routes in server.js
- [x] Test request validation and lifecycle transitions (unit tested)
- [x] Commit and push

---

### Day 10 — Friday, 21 August 2026
**Focus: Rating & Trust Score System**
- [x] Implement POST /api/requests/:id/rate (submit rating after completion)
- [x] Create server/services/trustScoreService.js (weighted score calculation)
- [x] Update mechanic's trustScore in MongoDB after each rating
- [x] Create TrustScore document per completed job
- [x] Test full flow: create request → complete → rate → verify score updated
- [x] Commit and push

---

### Day 11 — Monday, 25 August 2026
**Focus: Admin Routes**
- [x] Create server/controllers/adminController.js
- [x] Create server/routes/adminRoutes.js
- [x] Implement GET /api/admin/mechanics/pending (list pending verifications)
- [x] Implement PATCH /api/admin/mechanics/:id/verify (approve/reject mechanic)
- [x] Implement GET /api/admin/analytics (basic platform stats)
- [x] Protect all admin routes with role middleware (role: admin)
- [x] Commit and push

---

### Day 12 — Tuesday, 26 August 2026
**Focus: API Testing & Bug Fixes**
- [x] Create Postman collection for all API endpoints
- [x] Test all routes: Auth, Mechanics, Requests, Admin
- [x] Fix any validation errors or edge cases found
- [x] Add input validation middleware (express-validator)
- [x] Commit and push

---

### Day 13 — Wednesday, 27 August 2026 *(Guide Review Day)*
**Focus: MSG91 SMS Integration**
- [x] Create server/services/smsService.js (E.164 phone sanitization, MSG91 REST & Flow API, smart mock safeguard)
- [x] Implement sendJobAlert(mechanic, request) function via MSG91 Flow API with dynamic template variables (var1=issue, var2=location, var3=fare)
- [x] Implement sendArrivalOtp(user, otp, serviceRequest) for customer verification on mechanic arrival
- [x] Test SMS API gateway dispatch to real phone number (+91 79754 64020 — MSG91 gateway returns HTTP 200 with Request IDs)
- [x] Integrate SMS trigger into POST /api/requests flow & PATCH /api/requests/:id/status
- [x] Create interactive browser SMS testing dashboard at GET /sms-test
- [x] Commit and push
- [ ] *Pending Handset Delivery & Approval:* Physical SMS delivery to handset is not yet received; pending MSG91 template approval for `RapidFix_Dispatch` (ID: `6ab52c8a7b2d97cf9e0f96a2`) & TRAI DLT whitelisting by MSG91 support

---

### Day 14 — Thursday, 28 August 2026
**Focus: History & Profile Routes**
- [x] Implement GET /api/requests/user/history (user's past requests with pagination)
- [x] Implement GET /api/requests/mechanic/history (mechanic's job history with earnings aggregation)
- [x] Implement GET /api/mechanics/:id (mechanic public profile + trust score + security stripping)
- [x] Implement PATCH /api/mechanics/location (update mechanic live GPS location via GeoJSON Point)
- [x] Implement PATCH /api/mechanics/status (toggle mechanic online/offline duty status with admin verification gate)
- [x] Commit and push

---

### Day 15 — Friday, 29 August 2026
**Focus: Backend Review & Cleanup (Sprint 2 Finale)**
- [x] Review all route files for consistency and parameter precedence
- [x] Add proper HTTP status codes to all responses (200, 201, 400, 401, 403, 404, 429, 500)
- [x] Add rate limiting middleware (express-rate-limit: apiLimiter, authLimiter, smsLimiter)
- [x] Enhance centralized error handling for Mongoose CastError and ValidationErrors
- [x] Review and update SESSION_NOTES.md
- [x] Commit and push

---

## SPRINT 3 — React UI Foundation (Week 4–5: 2–14 Sep)

### Day 16 — Monday, 1 September 2026
**Focus: React Router & Project Structure**
- [ ] Create client/src folder structure (pages/, components/, services/, hooks/, context/)
- [ ] Set up React Router in App.jsx (all routes defined)
- [ ] Create placeholder page components (Login, UserDashboard, MechanicDashboard, AdminPanel, RequestTracking, MechanicProfile)
- [ ] Test navigation between pages
- [ ] Commit and push

---

### Day 17 — Tuesday, 2 September 2026
**Focus: Global Styles & Design System**
- [ ] Set up Google Fonts (Inter) in index.html
- [ ] Create global CSS variables (colors, spacing, typography)
- [ ] Create reusable components: Button, Card, LoadingSpinner, Badge
- [ ] Commit and push

---

### Day 18 — Wednesday, 3 September 2026 *(Guide Review Day)*
**Focus: Firebase Auth Setup in Frontend**
- [ ] Create client/src/services/firebase.js (Firebase SDK init)
- [ ] Implement Phone OTP flow (sendOTP, verifyOTP using Firebase Auth)
- [ ] Create AuthContext (stores user, token, loading state)
- [ ] Protect routes (redirect to Login if not authenticated)
- [ ] Commit and push

---

### Day 19 — Thursday, 4 September 2026
**Focus: Login Page UI**
- [ ] Build Login.jsx (phone input, Send OTP button, OTP input, Verify button)
- [ ] Connect to Firebase Auth flow
- [ ] On success: call POST /api/auth/verify-otp, store JWT in localStorage
- [ ] Handle errors (wrong OTP, expired OTP)
- [ ] Commit and push

---

### Day 20 — Friday, 5 September 2026
**Focus: Axios Setup & API Service Layer**
- [ ] Create client/src/services/api.js (Axios instance with base URL)
- [ ] Add request interceptor (attach JWT token to every request)
- [ ] Add response interceptor (handle 401 → redirect to login)
- [ ] Test API calls from React to Express
- [ ] Commit and push

---

### Day 21 — Monday, 8 September 2026
**Focus: User Dashboard Layout**
- [ ] Build UserDashboard.jsx layout
- [ ] Show user name, phone, active request status
- [ ] Add "Request Help" button
- [ ] Add Emergency SOS button (opens sms: URI with GPS coords)
- [ ] Commit and push

---

### Day 22 — Tuesday, 9 September 2026
**Focus: Service Request Form**
- [ ] Build request creation form (issue type dropdown, description, location auto-detect)
- [ ] Integrate Geolocation API (navigator.geolocation)
- [ ] On submit: call POST /api/requests
- [ ] Show loading and success/error states
- [ ] Commit and push

---

### Day 23 — Wednesday, 10 September 2026 *(Guide Review Day)*
**Focus: Mechanic Dashboard Layout**
- [ ] Build MechanicDashboard.jsx (active status toggle, incoming jobs, job history)
- [ ] Implement PATCH /api/mechanics/status toggle (active/inactive)
- [ ] Show current trust score and total jobs
- [ ] Commit and push

---

### Day 24 — Thursday, 11 September 2026
**Focus: Mechanic Registration UI**
- [ ] Build mechanic registration form (name, specialization, vehicle types, document upload)
- [ ] Implement file input for Aadhaar, Driving Licence
- [ ] Send multipart/form-data to POST /api/mechanics/register
- [ ] Show pending verification status after submission
- [ ] Commit and push

---

### Day 25 — Friday, 12 September 2026
**Focus: Admin Panel UI**
- [ ] Build AdminPanel.jsx layout (tabs: Pending Verifications, Active Requests, Analytics)
- [ ] Fetch and display pending mechanic verification requests
- [ ] Implement Approve / Reject buttons → PATCH /api/admin/mechanics/:id/verify
- [ ] Commit and push

---

### Day 26 — Monday, 15 September 2026
**Focus: Mechanic Profile Page**
- [ ] Build MechanicProfile.jsx (photo, name, specialization, trust score stars, reviews)
- [ ] Fetch data from GET /api/mechanics/:id
- [ ] Display trust score history as a list
- [ ] Commit and push

---

### Day 27 — Tuesday, 16 September 2026
**Focus: UI Review & Responsiveness**
- [ ] Test all pages on mobile viewport (375px width)
- [ ] Fix layout issues for mobile
- [ ] Add loading skeletons to data-fetching components
- [ ] Commit and push

---

## SPRINT 4 — Google Maps & Real-Time Tracking (Week 6–7: 17 Sep – 1 Oct)

### Day 28 — Wednesday, 17 September 2026 *(Guide Review Day)*
**Focus: Google Maps Integration**
- [ ] Create Google Cloud project and enable Maps JavaScript API
- [ ] Add Maps API key to .env (client-side: VITE_GOOGLE_MAPS_KEY)
- [ ] Create client/src/components/MapView.jsx
- [ ] Display map centered on user's GPS location
- [ ] Add mechanic markers from GET /api/mechanics/nearby
- [ ] Commit and push

---

### Day 29 — Thursday, 18 September 2026
**Focus: Mechanic Map Markers & Info Popup**
- [ ] Show mechanic markers with trust score color (green >4, yellow >2.5, red <2.5)
- [ ] On marker click: show popup with mechanic name, specialization, trust score, distance, ETA
- [ ] Add "Request This Mechanic" button in popup
- [ ] Commit and push

---

### Day 30 — Friday, 19 September 2026
**Focus: Socket.IO Client Setup**
- [ ] Create client/src/services/socket.js (Socket.IO client singleton)
- [ ] Connect to backend Socket.IO on app load
- [ ] Handle connection, disconnect, and reconnect events
- [ ] Commit and push

---

### Day 31 — Monday, 22 September 2026
**Focus: Real-Time Mechanic Location (Backend)**
- [ ] Create server/socket/socketHandlers.js
- [ ] Handle mechanic joining job room on job acceptance
- [ ] Handle mechanic emitting GPS location every 5 seconds
- [ ] Broadcast location to user's socket room
- [ ] Commit and push

---

### Day 32 — Tuesday, 23 September 2026
**Focus: Real-Time Mechanic Location (Frontend)**
- [ ] Build RequestTracking.jsx (live map with mechanic moving marker)
- [ ] Listen for mechanic-location socket event
- [ ] Update mechanic marker position smoothly on each update
- [ ] Show ETA countdown based on distance
- [ ] Commit and push

---

### Day 33 — Wednesday, 24 September 2026 *(Guide Review Day)*
**Focus: Job Assignment Flow**
- [ ] Handle job-assigned socket event on mechanic's device
- [ ] Show incoming job alert UI to mechanic (Accept / Reject buttons)
- [ ] On Accept: emit confirmation, create Socket.IO room, begin location tracking
- [ ] On Reject: notify next mechanic in queue
- [ ] Commit and push

---

### Day 34 — Thursday, 25 September 2026
**Focus: Job Status Updates**
- [ ] Mechanic can update job status: On the Way → Arrived → In Progress → Completed
- [ ] Each status update emitted via Socket.IO to user
- [ ] User sees status banner update in real time
- [ ] On Completed: close socket room, prompt user to rate mechanic
- [ ] Commit and push

---

### Day 35 — Friday, 26 September 2026
**Focus: Rating & Review UI**
- [ ] Build star rating component (1–5 stars, click to select)
- [ ] Add text review field
- [ ] On submit: call POST /api/requests/:id/rate
- [ ] Show updated trust score on mechanic profile
- [ ] Commit and push

---

### Day 36 — Monday, 29 September 2026
**Focus: Distance Matrix & ETA (Google Maps API)**
- [ ] Integrate Google Maps Distance Matrix API
- [ ] Calculate real driving ETA from mechanic to user on each location update
- [ ] Display ETA in minutes on tracking screen
- [ ] Commit and push

---

### Day 37 — Tuesday, 30 September 2026
**Focus: Socket.IO Review & Edge Cases**
- [ ] Handle mechanic disconnects during active job (show "Reconnecting..." to user)
- [ ] Handle user disconnects (keep job room alive for 60 seconds)
- [ ] Test multi-user scenario (2 users, 2 mechanics simultaneously)
- [ ] Commit and push

---

## SPRINT 5 — PWA, Offline Mode & Push Notifications (Week 8–9: 2–16 Oct)

### Day 38 — Wednesday, 1 October 2026 *(Guide Review Day)*
**Focus: PWA Setup**
- [ ] Install vite-plugin-pwa
- [ ] Configure vite.config.js for PWA (manifest, service worker)
- [ ] Create PWA manifest (app name, icons, theme color, display: standalone)
- [ ] Verify PWA install prompt on Chrome
- [ ] Commit and push

---

### Day 39 — Thursday, 2 October 2026
**Focus: Service Worker & App Shell Caching**
- [ ] Configure service worker to cache HTML, CSS, JS (app shell)
- [ ] Verify app loads from cache when offline (DevTools → Network → Offline)
- [ ] Add offline detection banner ("You are offline — showing cached data")
- [ ] Commit and push

---

### Day 40 — Friday, 3 October 2026
**Focus: IndexedDB Offline Caching (idb)**
- [ ] Create client/src/services/offline.js
- [ ] Store nearby mechanic list in IndexedDB after each fetch
- [ ] Load from IndexedDB when offline (fallback from API call)
- [ ] Test: go offline → refresh → mechanic list still shows
- [ ] Commit and push

---

### Day 41 — Monday, 6 October 2026
**Focus: Emergency SOS Feature**
- [ ] SOS button on User Dashboard (always visible, works offline)
- [ ] On tap: open native SMS with pre-filled message (GPS coordinates + emergency text)
- [ ] Show emergency contact cards (Police: 100, Ambulance: 108, Highway: 1033)
- [ ] One-tap call buttons for each emergency number
- [ ] Commit and push

---

### Day 42 — Tuesday, 7 October 2026
**Focus: Firebase Cloud Messaging (Backend)**
- [ ] Create server/services/notificationService.js
- [ ] Implement sendPushNotification(fcmToken, title, body) using Firebase Admin SDK
- [ ] Store mechanic FCM token in MongoDB when mechanic registers/logs in
- [ ] Trigger push notification when job is assigned to mechanic
- [ ] Commit and push

---

### Day 43 — Wednesday, 8 October 2026 *(Guide Review Day)*
**Focus: Firebase Cloud Messaging (Frontend)**
- [ ] Request notification permission from mechanic on login
- [ ] Get FCM token from Firebase SDK
- [ ] Send FCM token to backend (PATCH /api/mechanics/fcm-token)
- [ ] Handle incoming push notification when app is in background
- [ ] Test: job assigned → mechanic receives push notification on device
- [ ] Commit and push

---

### Day 44 — Thursday, 9 October 2026
**Focus: PWA & Notification Polish**
- [ ] Notification click → open app to job acceptance screen
- [ ] Test full flow: Request raised → SMS + Push sent to mechanic → Mechanic accepts → Tracking begins
- [ ] Fix any notification timing or delivery issues
- [ ] Commit and push

---

### Day 45 — Friday, 10 October 2026
**Focus: Offline Mode Review**
- [ ] Test all offline scenarios:
  - App load offline (service worker cache)
  - Mechanic list offline (IndexedDB cache)
  - SOS offline (sms: URI — no internet needed)
- [ ] Run Lighthouse PWA audit (target score > 90)
- [ ] Fix any PWA audit failures
- [ ] Commit and push

---

## SPRINT 6 — Testing, Deployment & Final Documentation (Week 10–11: 13–31 Oct)

### Day 46 — Monday, 13 October 2026
**Focus: Unit Testing Setup**
- [ ] Install Jest and testing libraries in both client/ and server/
- [ ] Write tests for trustScoreService.js (score calculation logic)
- [ ] Write tests for authMiddleware.js (valid token, expired token, missing token)
- [ ] Run tests: npm test
- [ ] Commit and push

---

### Day 47 — Tuesday, 14 October 2026
**Focus: API Integration Testing**
- [ ] Complete Postman collection for all endpoints
- [ ] Export and save Postman collection to project root
- [ ] Test all error cases (missing fields, wrong credentials, unauthorized access)
- [ ] Commit and push

---

### Day 48 — Wednesday, 15 October 2026 *(Guide Review Day)*
**Focus: End-to-End Flow Testing**
- [ ] Test complete user journey: Register → Login → Request Help → Track Mechanic → Rate
- [ ] Test complete mechanic journey: Register → Approved → Receive Job → Complete
- [ ] Test admin journey: Login → Approve Mechanic → View Analytics
- [ ] Document all test results
- [ ] Commit and push

---

### Day 49 — Thursday, 16 October 2026
**Focus: Cross-Browser & Mobile Testing**
- [ ] Test on Chrome, Firefox, Edge (desktop)
- [ ] Test on Chrome Android (mobile browser)
- [ ] Test on Safari iOS (limited PWA support — document limitations)
- [ ] Fix any browser-specific issues
- [ ] Commit and push

---

### Day 50 — Friday, 17 October 2026
**Focus: Performance Optimization**
- [ ] Run Lighthouse audit (Performance, Accessibility, SEO, PWA)
- [ ] Implement code splitting (React.lazy + Suspense) for large pages
- [ ] Compress images and optimize assets
- [ ] Target Lighthouse Performance score > 80
- [ ] Commit and push

---

### Day 51 — Monday, 20 October 2026
**Focus: Security Review**
- [ ] Review all API endpoints for missing auth middleware
- [ ] Test for common vulnerabilities (XSS, injection via Mongoose validators)
- [ ] Confirm helmet.js headers are applied
- [ ] Confirm rate limiting is active on auth routes
- [ ] Commit and push

---

### Day 52 — Tuesday, 21 October 2026
**Focus: Docker Setup + Firebase Storage Setup (Deferred from Day 4)**
- [ ] **Firebase Storage Setup (upgrade Firebase project to Blaze plan)**
  - [ ] Upgrade Firebase project to Blaze (pay-as-you-go) plan — add billing card
  - [ ] Enable Firebase Storage in asia-south1 region
  - [ ] Update storage security rules (authenticated users only)
  - [ ] Update server/middleware/uploadMiddleware.js to upload to Firebase Storage instead of local disk
  - [ ] Test document upload → verify file appears in Firebase Storage console
- [ ] Create server/Dockerfile
- [ ] Create .dockerignore
- [ ] Build Docker image locally (docker build)
- [ ] Run Docker container locally and test health check
- [ ] Commit and push


---

### Day 53 — Wednesday, 22 October 2026 *(Guide Review Day)*
**Focus: Google Cloud Run Deployment (Backend)**
- [ ] Install and configure Google Cloud CLI (gcloud)
- [ ] Authenticate with Google Cloud account
- [ ] Build and push Docker image to Google Artifact Registry
- [ ] Deploy to Cloud Run (set environment variables from .env)
- [ ] Verify backend health check at Cloud Run URL
- [ ] Commit and push

---

### Day 54 — Thursday, 23 October 2026
**Focus: Firebase Hosting Deployment (Frontend)**
- [ ] Install Firebase CLI (npm install -g firebase-tools)
- [ ] Run firebase init (Hosting, select project)
- [ ] Build React app: npm run build in client/
- [ ] Deploy: firebase deploy
- [ ] Verify frontend loads at Firebase Hosting URL
- [ ] Update CORS in backend to allow Firebase Hosting URL
- [ ] Commit and push

---

### Day 55 — Friday, 24 October 2026
**Focus: Production Environment Testing**
- [ ] Test complete app flow using deployed URLs (not localhost)
- [ ] Verify MongoDB Atlas connects from Cloud Run (whitelist Cloud Run NAT IP if needed)
- [ ] Verify Firebase Auth works on deployed frontend
- [ ] Verify Socket.IO works between deployed frontend and Cloud Run backend
- [ ] Fix any production-specific issues
- [ ] Commit and push

---

### Day 56 — Monday, 27 October 2026
**Focus: Final Documentation**
- [ ] Complete PROJECT_REPORT.md with all implemented features
- [ ] Update SESSION_NOTES.md with complete history
- [ ] Complete all remaining diary entries (Days 4–56)
- [ ] Final review of .env.example (ensure all new variables documented)
- [ ] Commit and push

---

### Day 57 — Tuesday, 28 October 2026
**Focus: Code Freeze & Final Review**
- [ ] Code freeze — no new features after this point
- [ ] Final git log review (all commits clean and descriptive)
- [ ] Ensure GitHub repository is up to date
- [ ] Final Lighthouse audit on production URLs
- [ ] Commit and push

---

### Day 58 — Wednesday, 29 October 2026 *(Final Guide Review)*
**Focus: Project Presentation Preparation**
- [ ] Prepare demo script for viva (step-by-step user + mechanic + admin flow)
- [ ] Prepare architecture diagram for presentation
- [ ] List all technologies used with justification
- [ ] Rehearse live demo on deployed URLs

---

### Day 59–61 — Thursday–Saturday, 30–31 October 2026
**Focus: Buffer & Submission**
- [ ] Fix any last-minute issues from guide review
- [ ] Final submission preparation
- [ ] Project submitted ✅

---

## Summary Tracker

| Phase | Days | Status |
|-------|------|--------|
| Sprint 1 — Foundation | Days 1–5 | 5/5 Complete ✅ |
| Sprint 2 — Auth & APIs | Days 6–15 | 10/10 Complete ✅ |
| Sprint 3 — React UI | Days 16–27 | 0/12 Complete |
| Sprint 4 — Maps & Tracking | Days 28–37 | 0/10 Complete |
| Sprint 5 — PWA & Notifications | Days 38–45 | 0/8 Complete |
| Sprint 6 — Testing & Deployment | Days 46–61 | 0/16 Complete |
| **Total** | **61 working days** | **15/61 Complete** |

---

*Last updated: 29 August 2026 — after Day 15 completion & Week 3 Diary update*
*Next session: Sprint 3 / Day 16 — React Router & Frontend Project Structure*

