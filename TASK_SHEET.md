# RapidFix — Day-Wise Task Sheet
## Phase-II Implementation Plan (11 August – 31 October 2026)

> **Status Legend:**
> - `[x]` Completed
> - `[ ]` Pending
> - `[-]` Skipped / Moved

---

## SPRINT 1 — Foundation & Setup (Week 1: 11–16 Aug)

### Day 1 — Monday, 11 August 2026
**Focus: External Service Setup & Architecture**
- [x] Inspect project root and existing documentation
- [x] Create MongoDB Atlas account
- [x] Deploy M0 free-tier cluster ("Rapidfix", Google Cloud, Mumbai)
- [x] Configure database user and network access (local IP + 0.0.0.0/0)
- [x] Obtain MongoDB connection string
- [x] Evaluate notification architecture (adopt in-app dynamic PIN handshake & WebSockets instead of cellular SMS)
- [x] Save all credentials securely offline
- [x] Create SESSION_NOTES.md

---

### Day 2 — Tuesday, 12 August 2026
**Focus: Frontend Initialisation & Environment Setup**
- [x] Verify Node.js (v24.13.1) and npm (v11.8.0)
- [x] Create project folder structure (client/ and server/)
- [x] Initialise Vite + React 18 project in client/
- [x] Verify dev server at http://localhost:8080/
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
- [x] Broadcast real-time dispatch alerts to top 3 nearby mechanics via Socket.IO events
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
**Focus: Secure On-Screen Arrival PIN & In-App Handshake Verification (Uber-style)**
- [x] Design zero-latency in-app arrival PIN handshake (eliminates telecom SMS dependency & DND failures)
- [x] Implement secure 4-digit arrivalOtp generation on mechanic arrival event
- [x] Implement role-based anti-cheat sanitization (PIN visible ONLY to vehicle owner, hidden from mechanic API)
- [x] Implement atomic PIN verification before transitioning status to `in_progress`
- [x] Scaffold Socket.IO real-time dispatch events for instant mechanic job cards (`request_created`, `request_status_updated`)
- [x] Test complete end-to-end handshake flow (user generates request → mechanic arrives → customer shares PIN → verified)
- [x] Commit and push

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
- [x] Add rate limiting middleware (express-rate-limit: apiLimiter, authLimiter, requestLimiter)
- [x] Enhance centralized error handling for Mongoose CastError and ValidationErrors
- [x] Review and update SESSION_NOTES.md
- [x] Commit and push


---

## SPRINT 3 — React UI Foundation & Stitch UX Implementation (Week 4–5: 2–16 Sep)

> **Sprint 3 UI/UX & Brand Standards (STRICT MANDATES):**
> 1. **Typography Pair**: **`Plus Jakarta Sans`** (weights 600, 700, 800) for Headings, ETAs, Pricing, and Action CTAs + **`Inter`** (weights 400, 500, 600) for Body, Inputs, Forms, and Data Tables.
> 2. **Brand Logo**: Use official SVG logo at `client/public/logo.svg` (`/logo.svg`) across all Navbars, Auth headers, Splash screens, and Tax Invoices.
> 3. **Iconography Standard**: **`lucide-react` ONLY**. Strictly NO AI-generated icons, no distorted or inconsistent SVGs. All icons must be clean, crisp, 24x24 grid, 2px stroke Lucide icons.
> 4. **Aesthetic Philosophy**: Clean, human-crafted Swiggy/Zomato/Uber white & slate aesthetic. 16px radius (`rounded-xl`), 1px solid hairline borders (`#E2E8F0`), zero neon glows or dark sci-fi tropes.

### Day 16 — Monday, 1 September 2026
**Focus: React Router, Lucide Icons & Route Architecture**
- [x] Install `lucide-react` icon library in `client/` (`npm install lucide-react`)
- [x] Create client/src folder structure (`pages/`, `components/`, `services/`, `hooks/`, `context/`)
- [x] Verify brand logo asset at `client/public/logo.svg` (`/logo.svg`)
- [x] Set up React Router in `App.jsx` with routes mapped to all Stitch user journeys:
  - [x] Customer flow: Login (`/`), Breakdown Issue Picker (`/services`), Confirmation Sheet (`/request/confirm`), Finding Radar (`/request/radar`), Live Tracking & Handshake (`/tracking/:id`), Service Review & Bill (`/request/:id/bill`), Saved Vehicles & Garage (`/history`)
  - [x] Mechanic flow: Onboarding & KYC (`/mechanic/kyc`), Shift Dashboard & Duty Toggle (`/mechanic/dashboard`), Dispatch Alert (`/mechanic/alert`), Navigation (`/mechanic/nav/:id`), Handshake PIN & Active Repair (`/mechanic/job/:id`), Earnings Ledger (`/mechanic/earnings`)
  - [x] Admin flow: Platform Overview & KPIs (`/admin`), KYC Moderation & Inspector (`/admin/kyc`), Live Citywide Dispatches (`/admin/dispatches`), Insurance Tax Invoice (`/invoice/:id`)
- [x] Create placeholder page components with structured error boundaries and Lucide icon placeholders
- [x] Test navigation and route transitions between all views
- [x] Commit and push

---

### Day 17 — Tuesday, 2 September 2026
**Focus: Global Styles & Stitch Design System Tokens**
- [x] Import Google Fonts in `index.html`: `Plus Jakarta Sans` (headings, ETAs, prices) and `Inter` (body, inputs, tables)
- [x] Define CSS design tokens in `index.css` following `DESIGN.md` (Swiggy/Zomato clean white aesthetics, zero neon glows):
  - [x] Core Palette: `--primary-amber: #EA580C`, `--primary-amber-dark: #A33900`, `--trust-blue: #1D4ED8`, `--emerald-green: #059669`, `--slate-900: #0F172A`, `--surface-bg: #FAF8FF` / `#F8FAFC`, `--card-bg: #FFFFFF`
  - [x] Geometry & Borders: `--radius-xl: 16px` (`rounded-xl`), 1px hairline solid borders (`#E2E8F0`), soft ambient elevation shadows (`0 4px 14px rgba(15,23,42,0.06)`)
- [x] Build reusable atomic components using `lucide-react` icons and `/logo.svg`:
  - [x] `Navbar`: Clean header featuring `/logo.svg`, user role indicator, notification bell, and tokens link
  - [x] `Button`: Primary amber CTA, secondary ghost, danger SOS pill, loading spinner
  - [x] `Card`: Clean elevated card with 16px radius and hairline border, interactive hover states
  - [x] `Badge`: Emerald green verified, amber in-progress, slate muted, with Lucide icons
  - [x] `PulseDot`: Live radar and online status beacon with CSS radar ring animations
  - [x] `Input`: 48px mobile touch targets, amber focus ring, prefix icons, error states
  - [x] `MobileContainer`: Responsive roadside device frame (440px on desktop, 100% on phone)
- [x] Create Design System Showcase page at `/design-system` for live visual inspection
- [x] Commit and push

---

### Day 18 — Wednesday, 3 September 2026 *(Guide Review Day)*
**Focus: Firebase Auth Setup in Frontend**
- [x] Create `client/src/services/firebase.js` (Firebase Phone Auth SDK init)
- [x] Set up invisible reCAPTCHA container and `+91` Indian mobile validation format
- [x] Implement Phone OTP service functions (`sendPhoneOtp`, `verifyPhoneOtp` via Firebase Auth)
- [x] Create centralized Axios service in `client/src/services/api.js` with automatic Bearer token interceptor
- [x] Create `AuthContext.jsx` (stores user state, role: `customer` / `mechanic` / `admin`, JWT, and localStorage sync)
- [x] Implement `<ProtectedRoute role="..." />` route guard redirecting unauthenticated users to Login
- [x] Integrate active role switcher and auth controls into Navbar
- [x] Commit and push

---

### Day 19 — Thursday, 4 September 2026
**Focus: Mobile Login & Role Switcher UI (Stitch Screen 1)**
- [x] Build `Screen 1: Mobile Login & OTP Verification` (`client/src/pages/customer/LoginPage.jsx`):
  - [x] Dual-role pill switcher toggle (`Vehicle Owner` vs `Mechanic Partner`)
  - [x] Indian mobile number input with fixed `+91` flag icon and 10-digit validation
  - [x] 6-digit individual auto-advancing OTP input boxes with auto-paste and backspace navigation
  - [x] 30-second resend countdown timer with "Resend OTP via SMS" action
  - [x] Integration with Firebase Phone Auth flow (`sendPhoneOtp`, `verifyPhoneOtp`)
  - [x] Post-OTP verification hook calling `POST /api/auth/verify-token`, storing JWT, and routing to respective role dashboard
  - [x] Evaluator one-click shortcut buttons for instant grading & demo walkthroughs
  - [x] Highway emergency offline toll-free helpline (1800-RAPID-FIX)
  - [x] Full pedagogical code comments matching backend standards
- [x] Handle error states (invalid OTP, expired session, network failure)
- [x] Commit and push

---

### Day 20 — Friday, 5 September 2026
**Focus: Dedicated Admin Portal, Universal RBAC Route Guards & Port 8080 Migration**
- [x] Strict frontend port migration: Port 8080 bound with `host: true`, port 5173 completely purged
- [x] Create `client/src/services/api.js` (Axios singleton with `http://localhost:5000/api` base URL)
- [x] Implement request interceptor (attach JWT Bearer token to every request)
- [x] Implement response interceptor (handle 401 token expiry → clear state & redirect to Login)
- [x] Dedicated Admin Portal (`/admin/login`):
  - [x] Clean email + password credentials authentication (configured via secure environment variables & bcrypt hash)
  - [x] Removed phone/OTP requirement for Admin; public login page strictly consumer/driver & mechanic partner
  - [x] Backend bcrypt verification & authentic JWT generation with `role: 'admin'`
- [x] Universal Role-Based Access Control (`RoleRoute.jsx`):
  - [x] Vehicle Owner logged in → only allowed on Customer pages (`/services`, `/request/confirm`, `/request/radar`, `/tracking/:id`, etc.)
  - [x] Mechanic Partner logged in → only allowed on Mechanic pages (`/mechanic/dashboard`, `/mechanic/kyc`, etc.)
  - [x] Admin logged in → only allowed on Admin pages (`/admin`, `/admin/kyc`, etc.)
  - [x] Unauthenticated guests redirected to `/` (or `/admin/login` for admin pages)
- [x] Test end-to-end API integration between React and Express backend
- [x] Security Hardening & Enterprise Logging (Post-Review):
  - [x] Purged all hardcoded administrative credentials from documentation and codebase
  - [x] Integrated Winston structured logging (`server/config/logger.js`) with console, `combined.log`, and `error.log` transports
  - [x] Streamed Morgan HTTP request logger into Winston transport
  - [x] Integrated Winston into MongoDB connection events and global error handler
  - [x] Excluded `logs/` and `server/logs/` in `.gitignore`
- [x] Update SESSION_NOTES.md and documentation

---

### Day 21 — Monday, 8 September 2026
**Focus: Customer PWA Home Dashboard, Dedicated 2-Step Breakdown Selection, Multimedia Pipeline & Mobile BottomNav**
- [x] **Customer Profile Gate (First-Time User Onboarding)**:
  - [x] Intercept first-time users lacking `name` / `email` after OTP verification with a streamlined 10-second modal (`ProfileGateModal.jsx`)
  - [x] Update profile via `PATCH /api/auth/profile` and direct `AuthContext` sync
- [x] **Dual-Engine Geolocation & Address Selector Engine**:
  - [x] Screen State 1 (Location Permission Prompt): GPS detect vs manual entry
  - [x] Screen State 2 (Select Location Bottom Sheet): Autocomplete search + Saved Addresses
  - [x] Screen State 3 (Interactive Map Pin Adjuster Modal): Draggable pin + reverse geocoding + highway landmark note
  - [x] Dual-Engine fallback (Google Maps Platform + OpenStreetMap Nominatim fallback)
- [x] **Navbar Mobile App / PWA Overhaul (`Navbar.jsx`)**:
  - [x] Show full brand logo and title ONLY on Login screen.
  - [x] On internal app views: show location pill (Left: `📍 BREAKDOWN SPOT ▾`) dedicated to location with `flex: 1`, `min-width: 0`, and text truncation (`text-overflow: ellipsis`).
  - [x] Right side: Sleek user avatar circle (Option A: 34px primary border anchor, displaying user initial or user icon) with outside-click profile dropdown card, restoring visual balance with zero header overlap down to 320px.
  - [x] Removed redundant notification bell (`🔔`) and loose helpline button (`📞`) from navbar to keep top bar focused, clean, and balanced.
- [x] **Customer Home Hub Rebuild — Concept 1: Instant Action & Highway Safety (`ServicesPage.jsx`)**:
  - [x] Auto-prompt location bottom sheet if breakdown coordinates are unset on launch.
  - [x] Current Booking / Active Order Banner: Real-time status with 1-tap jump to active dispatch tracking.
  - [x] Emergency 24x7 Roadside SOS banner with single authoritative `[Get help]` trigger connecting to 1033 (NHAI) & 112 (Police/Medical).
  - [x] Primary Action Grid: "Book a Mechanic" (navigates to `/book-mechanic`) and "Order Fuel / Spares".
  - [x] Common Breakdown Shortcuts: 6 clean 1-tap tiles (Flat Tyre ₹249, Battery Jump ₹299, Towing ₹799, Fuel Delivery ₹299, Key Lockout ₹349, Overheating ₹499) navigating directly to Step 2 with pre-selected problem.
  - [x] Active Breakdown Vehicle (My Garage) Card: Registered vehicle status with 1-tap `[Manage / Switch]` link.
  - [x] Highway Breakdown Safety Rules: Essential 3-step checklist (Hazard Indicators, Behind Crash Barriers, Arrival PIN Handshake).
  - [x] Quick Action Hub: "Track Service", "Trip History", and "RF Wallet" dynamically displaying live wallet balance from MongoDB Atlas.
- [x] **Dedicated Full-Screen Breakdown Selection Flow (`BookMechanicPage.jsx` at `/book-mechanic`)**:
  - [x] Step 1/2: Select vehicle category (Bike, Scooter, Car, SUV/Commercial) + background-verified trust badge.
  - [x] Step 2/2: Vehicle-specific problem options mapped to backend enums (`puncture_repair`, `battery_jumpstart`, `engine_repair`, `towing`, `overheating`, `key_unlock`, `electrical_repair`, `other`).
  - [x] Dedicated Standalone Audio Note Recording Input (`startRecordingAudio`, `stopRecordingAudio`, playback preview, and timer).
  - [x] Dedicated Photo & Video Attachments Card (`Take Photo`, `Record Video`, `Gallery` with native camera capture triggers and upload to `/api/requests/upload-media`).
  - [x] Removed redundant second breakdown location selection card (`serviceAddressBar`); top navbar serves as the single source of truth for location.
  - [x] Sticky bottom action bar transitioning to Day 22 Confirmation Sheet (`/request/confirm`).
- [x] **Full-Stack Multimedia Pipeline & Storage (`uploadMiddleware.js`, `requestRoutes.js`, `requestController.js`, `ServiceRequest.js`)**:
  - [x] Enhanced Multer middleware supporting multi-type file ingestion: images (`jpeg`, `png`, `webp`), audio (`webm`, `mp3`, `m4a`, `wav`, `ogg`), and video (`mp4`, `webm`, `quicktime`) up to 25MB per file.
  - [x] Created `POST /api/requests/upload-media` endpoint returning structured `{ url, fileType, originalName, size }`.
  - [x] Added `RequestMediaSchema`, `issueMedia: [RequestMediaSchema]`, and `issueAudio: RequestMediaSchema` to MongoDB `ServiceRequest` model.
  - [x] Added `requestAPI.uploadMedia` in frontend `client/src/services/api.js`.
- [x] **Cross-Screen Redundancy Elimination & Single Source of Truth**:
  - [x] **Location**: Top navbar is the sole location selector; removed duplicate location card from booking step form.
  - [x] **Emergency**: Single authoritative `Roadside Emergency 24×7` card on Home page body (`[Get help]`); removed `📞` from navbar and `SOS` from bottom nav.
  - [x] **Profile**: Single authoritative profile management in BottomNav `Account` drawer; removed `M` avatar circle from customer navbar.
- [x] **Emergency Roadside SOS Modal (`EmergencySosModal.jsx`)**:
  - [x] Built responsive modal with one-touch emergency dispatch dialers:
    - [x] NHAI Highway Emergency Toll-Free (`tel:1033`)
    - [x] National Emergency / Police / Ambulance (`tel:112`)
    - [x] RapidFix 24×7 Control Room (`tel:18007274334`)
  - [x] Live GPS coordinates and reverse-geocoded breakdown spot display for motorists to recite to emergency operators.
- [x] **Dynamic Database Integration for Wallet**:
  - [x] Added `walletBalance: { type: Number, default: 0, min: 0 }` to MongoDB `UserSchema` (`server/models/User.js`).
  - [x] Updated `authController.js` (`verifyOtp` and `getMe`) to return live `walletBalance`.
  - [x] Migrated existing MongoDB Atlas user documents to have real database `walletBalance`.
  - [x] Replaced hardcoded `1500` placeholders with live `(user?.walletBalance ?? 0).toLocaleString('en-IN')` in `BottomNav.jsx` and `ServicesPage.jsx`.
- [x] **Clean 3-Tab Mobile Bottom Navigation Bar (`BottomNav.jsx`)**:
  - [x] Tab 1: **Home** (`/services`)
  - [x] Tab 2: **Activity** (`/history` with live green pulse beacon for in-flight requests)
  - [x] Tab 3: **Account** (Integrated slide-up account drawer showing customer profile details, verified badge, bookings link, and logout action)
  - [x] Eliminated redundant `SOS` tab from bottom navigation bar (centralized emergency in page banner).
- [x] **Dedicated Emergency Fuel Delivery Flow (`FuelOrderModal.jsx`)**:
  - [x] Built focused fuel delivery modal asking only fuel parameters (zero vehicle repair category confusion).
  - [x] Fuel Type toggle: Petrol (₹102/L) vs Diesel (₹88/L) with engine mismatch safety warning.
  - [x] Canister Quantity options: 3 Litres (2-wheelers), 5 Litres (Cars - Recommended), 10 Litres (SUVs/Commercial).
  - [x] Vehicle Registration Plate field for rapid roadside identification.
  - [x] Roadside breakdown GPS location readout from `LocationContext`.
  - [x] Transparent itemized pricing card (Fuel cost + ₹250 roadside hazmat delivery fee = Total).
  - [x] Direct dispatch calling `requestAPI.createRequest` with `issueType: 'fuel_delivery'` and auto-navigating to `/request/radar`.
- [x] **Backend Fuel Delivery Schema & Controller (`ServiceRequest.js`, `requestController.js`)**:
  - [x] Added `FuelDeliveryDetailsSchema` (`fuelType`, `quantityLitres`, `fuelCostPerLitre`, `fuelCostTotal`, `deliveryFee`) to MongoDB `ServiceRequest`.
  - [x] Updated `createRequest` controller to parse `fuelDeliveryDetails`, set `partsCharge` & `laborCharge`, and persist details.
- [x] **Customer Home Cleanliness & Master Design Cohesion (`ServicesPage.jsx`)**:
  - [x] Completely removed 6-tile "Common Breakdown Issues" card and unused icon dependencies.
  - [x] Connected "Order Fuel / Spares" card directly to `FuelOrderModal`.
  - [x] Cleaned up obsolete styles and eliminated all non-theme colors.
- [x] **Step 3: Vehicle Photo & Number Plate Identification Flow (`BookMechanicPage.jsx`)**:
  - [x] Expanded customer breakdown booking flow from 2 steps to **3 steps**:
    - [x] Step 1: Vehicle Category (Bike, Scooter, Car, SUV)
    - [x] Step 2: Breakdown Problem Checklist & Voice Note Recording
    - [x] Step 3: Vehicle Identification & Number Plate Photo
  - [x] Authentic Indian High-Security Registration Plate (HSRP) input box with blue `IND` stripe and bold uppercase plate formatting.
  - [x] Direct mobile camera capture (`capture="environment"`) & gallery upload for vehicle photo showing number plate.
  - [x] Live photo preview card with green `✓ Plate Photo Attached` badge and `[ Retake Photo ]` action.
  - [x] Strict validation guard preventing navigation to Confirmation if plate number or plate photo is missing.
- [x] **Vehicle Spotting Integration across Confirmation & Mechanic Alerts**:
  - [x] Updated `ConfirmPage.jsx` to render vehicle number plate badge and thumbnail preview of the uploaded spotting photo.
  - [x] Updated `AlertPage.jsx` (mechanic broadcast alert) to display customer vehicle number plate and spotting photo thumbnail for roadside identification.
  - [x] Updated `ServiceRequest.js` schema (`VehicleSnapshotSchema` and top-level `vehiclePlatePhoto`).
  - [x] Updated `requestController.js` to parse, validate, and broadcast `vehiclePlatePhoto` and `registrationNo` via Socket.IO.
- [x] **Day 21 Component & Module Inventory**:
  - `client/src/components/common/FuelOrderModal.jsx` (New)
  - `client/src/components/common/EmergencySosModal.jsx` (New)
  - `client/src/components/layout/BottomNav.jsx` (New)
  - `client/src/pages/customer/BookMechanicPage.jsx` (New / Updated — 3-step breakdown flow with plate & photo capture)
  - `client/src/pages/customer/ConfirmPage.jsx` (Updated — displays vehicle plate badge & spotting photo thumbnail)
  - `client/src/pages/mechanic/AlertPage.jsx` (Updated — displays vehicle plate & spotting photo thumbnail for mechanic)
  - `client/src/components/layout/Navbar.jsx` (Updated — location single source of truth, zero overlap, neutral theme styling)
  - `client/src/pages/customer/ServicesPage.jsx` (Updated — dedicated fuel modal trigger, removed breakdown shortcuts, authentic design tokens)
  - `server/models/User.js` (Updated — added `walletBalance`)
  - `server/controllers/authController.js` (Updated — returns `walletBalance`)
  - `server/models/ServiceRequest.js` (Updated — multimedia & audio schema, added `fuelDeliveryDetails`, `vehiclePlatePhoto`)
  - `server/controllers/requestController.js` (Updated — `uploadMedia`, `fuelDeliveryDetails`, `vehiclePlatePhoto` broadcast)
  - `server/middleware/uploadMiddleware.js` (Updated — audio, video, image Multer filter)
  - `server/routes/requestRoutes.js` (Updated — registered `/upload-media`)
  - `client/src/services/api.js` (Updated — `uploadMedia` API helper)

---

### Day 22 — Tuesday, 9 September 2026
**Focus: Slide-Up Breakdown Confirmation (Stitch Screen 3 + Vehicle-Tier Platform Fee Monetization Model)**
- [x] Build `Screen 3: Breakdown Confirmation Sheet` (`client/src/pages/customer/ConfirmPage.jsx`):
  - [x] Vehicle snapshot with verified HSRP plate badge, photo thumbnail & camera badge fallback.
  - [x] Reverse-geocoded GPS address card with live coordinate readout and editable landmark note.
  - [x] 3-tier Urgency selector chips (`Standard`, `Urgent`, `Critical Highway SOS`).
  - [x] Stacked problem diagnostic cards eliminating text collision and itemized service-by-service rates.
  - [x] **Vehicle-Tier Percentage Platform Fee (Idea 1)**:
    - [x] Database: Added `platformFee`, `platformFeeRate`, and `gst` to `FareSchema` in `server/models/ServiceRequest.js`.
    - [x] Backend: Added `VEHICLE_PLATFORM_RATES` (`Bike: 7%`, `Scooter: 8%`, `Car: 10%`, `SUV: 12%`) with auto-recalculation upon job completion.
    - [x] Stepper: Dynamic platform fee & GST computation in `client/src/pages/customer/BookMechanicPage.jsx`.
    - [x] Confirmation Sheet: Rendered transparent `RapidFix Tech & Safety Fee ({platformFeePercent}% • {vehicleType})` row with green trust badge in `client/src/pages/customer/ConfirmPage.jsx`.
    - [x] Invoicing & Bill: Synchronized `BillPage.jsx` and `TaxInvoicePage.jsx` to reflect 10% platform fee and accurate 18% GST.
  - [x] Roadside SLA & Workmanship Guarantee trust strip (`~30–45 mins on-spot` + `48-Hour RapidFix Guarantee`).
  - [x] Low-Network Highway Fallback Banner (IndexedDB offline queue integration).
  - [x] UI Hygiene: Removed internal developer planning badge (`STITCH SCREEN 3 • DISPATCH BRIDGE`) from header for a clean, centered `Confirm Breakdown` title.
  - [x] Session Draft Rehydration & Refresh Resilience (`sessionStorage`):
    - [x] Auto-sync all breakdown selections (`selectedVehicle`, `selectedProblems`, `notes`, `vehicleNumber`, `vehiclePlatePhoto`, `address`, `landmark`) to `sessionStorage ('rapidfix_breakdown_draft')`.
    - [x] Page Refresh (`F5`) Protection: Automatically rehydrates all user inputs on reload without resetting to defaults.
    - [x] Permanent Photo Caching: Fixed photo disappearance on refresh by prioritizing backend `/uploads/...` paths and Base64 Data URLs over ephemeral in-memory `blob:` pointers.
    - [x] Lossless Back / Edit Navigation: Enhanced `handleBack` in `ConfirmPage.jsx` to pass complete draft state back to `BookMechanicPage.jsx` so entered plate numbers and photos are never lost.
    - [x] Draft Auto-Cleanup: Purges draft from `sessionStorage` once `createRequest` successfully dispatches.
  - [x] "Confirm & Find Nearby Mechanic" submit button calling `POST /api/requests` with platform fee and vehicle category.
- [x] On successful submission: redirect to Nearby Mechanics Radar Screen (`/request/radar`).
- [x] **Active Flow & Authentication Hardening (Hardcoded Fallback & Auth Bypass Sanitization)**:
  - [x] **Backend Auth Controller (`authController.js`)**:
    - [x] Purged silent fallback phone `+917975464020` in simulated auth token decoder; enforced strict phone number requirement with `400 Bad Request` validation.
    - [x] Removed hardcoded test mechanic bypass (`isTestMechanic` auto-approving `+919876543210` / `+919999999999`); all newly registered mechanics default to `verificationStatus: 'pending'` and `isVerified: false`.
    - [x] Removed hardcoded admin auto-promotion (`phone === '+919999999999'`); admin authentication strictly verifies pre-existing admin role in MongoDB Atlas with `403 Forbidden` guard.
    - [x] Removed hardcoded phone fallback `+919999999999` in `generateToken` in `adminLogin` and `getDevToken`.
  - [x] **Active Client Components**:
    - [x] `Navbar.jsx`: Replaced hardcoded fallback `+91 98765 43210` with `{user?.phone || user?.email || 'Verified Account'}`.
    - [x] `BottomNav.jsx`: Replaced hardcoded fallback `+91 98765 43210` in the user drawer header with `{user?.phone || user?.email || 'Verified Account'}`.
    - [x] `ConfirmPage.jsx`: Replaced hardcoded fallback plate `'KA 04 MB 1234'` with actual input or `'Plate Not Provided'`; resolved `/uploads/` URLs dynamically via `import.meta.env.VITE_API_URL` instead of hardcoded `http://localhost:5000`.
    - [x] `FuelOrderModal.jsx`: Replaced `'KA-04-MB-1234'` fallback plate with dynamic prefill from authenticated user profile vehicles (`user?.vehicleNumber || user?.vehicles?.[0]?.registrationNo || ''`).
    - [x] `LoginPage.jsx`: Removed hardcoded simulated persona names (`"Ramesh Kumar"` and `"Rahul Sharma"`) in favor of standard persona titles (`"Mechanic Partner"` and `"Vehicle Owner"`).
    - [x] `AlertPage.jsx`: Replaced hardcoded plate `'KA-04-MB-1234'` with `state.vehicleNumber || state.registrationNo || 'Plate Not Provided'`.
  - [x] Preserved planned static mockup screens (`HistoryPage`, `BillPage`, `TaxInvoicePage`, `RadarPage`, `TrackingPage`, `DashboardPage`, `EarningsPage`, `AdminOverviewPage`, `AdminDispatchesPage`, `AdminKYCPage`) without premature scope creep.
- [x] Commit and push

---

### Day 23 — Wednesday, 10 September 2026 *(Guide Review Day)*
**Focus: Mechanic Dashboard & Duty Toggle (Stitch Screen 9)**
- [x] Build `Screen 9: Mechanic Dashboard & Duty Toggle` (`client/src/pages/mechanic/DashboardPage.jsx` & `client/src/pages/MechanicDashboard.jsx`):
  - [x] Strict alignment with RapidFix Customer Master Design (Midnight Slate `#0F172A`, Canvas `#F8FAFC`, `#FFFFFF`, `#E2E8F0`)
  - [x] Mandatory automatic GPS location detection on mount with compulsory location permission gate modal
  - [x] Modern sliding Online / Offline duty toggle switch calling `PATCH /api/mechanics/status` with live GPS location readout
  - [x] Live interactive map embedded inside Discovery Radar with concentric 5 km pulsing wave overlay and center navigation marker
  - [x] Compact 3-card shift telemetry grid (Today's Earnings, Completed Jobs, Trust Score) 100% database-backed with zero hardcoding
  - [x] Removed clutter: removed Profile details block, Today's Jobs list, and 24x7 Partner Desk per user directive
  - [x] Restored standard RapidFix header in `Navbar.jsx` matching customer navigation
  - [x] Backend endpoint `GET /api/mechanics/dashboard` providing authenticated shift telemetry, earnings, and recent jobs
  - [x] Socket.IO broadcast (`mechanic:status_updated`) on duty state transitions
- [x] Commit and push

---

### Day 24 — Thursday, 11 September 2026
**Focus: Mechanic Registration & KYC Multi-Step Form (Stitch Screen 8)**
- [x] Build `Screen 8: Mechanic Onboarding & KYC Multi-Step Form` (`client/src/pages/MechanicKYC.jsx` & `client/src/pages/mechanic/KYCPage.jsx`):
  - [x] Step 1: Personal profile & workshop details
  - [x] Step 2: Vehicle specialization checkboxes (2-Wheeler, 4-Wheeler, Heavy Vehicles, Emergency recovery)
  - [x] Step 3: Aadhaar identity card & document upload
  - [x] Step 4: Commercial Driving Licence photo/PDF upload
  - [x] Step 5: Mobile toolkit inspection & workshop storefront photo upload
  - [x] Step 6: Police verification certificate status
  - [x] Multi-part form-data submission to `POST /api/mechanics/register` with pending verification banner
- [x] Show authoritative post-submission verification review status (Pending review, Approved badge, or Rejected with reason)
- [x] Commit and push

---

### Day 25 — Friday, 12 September 2026
**Focus: Admin Operations Command HQ & KYC Moderation (Stitch Screens 14 & 15 — Option A Rebuild)**
- [x] Rebuilt `Screen 14: Admin Platform Overview & Live KPIs` into unified 5-Tab Operations Command Center (`client/src/pages/admin/AdminOverviewPage.jsx`):
  - [x] Dedicated Operations HQ Navbar: Replaced customer location selector with authoritative Operations HQ live beacon for `role === 'admin'` in `Navbar.jsx`.
  - [x] Tab 1: Live Command Center & Dispatches Matrix with real MongoDB telemetry, status filters, search, and incident dossier drawer.
  - [x] Tab 2: Embedded KYC Moderation Inspector with forensic zoom (1x to 4x), 90° rotation, and instant approve/reject verification.
  - [x] Tab 3: Mechanics & Fleet Directory with vehicle specialization filters, duty toggle status, and one-click compliance suspension/reactivation.
  - [x] Tab 4: Service Requests Historical Audit Ledger with OTP security handshake verification and customer/mechanic audit trails.
  - [x] Tab 5: Platform Revenue, Convenience Fees & Statutory GST 18% Ledger with GMV calculation, net partner disbursements, and tax filing log.
- [x] Removed static mockups: Forwarded `AdminDispatchesPage.jsx` to live `/admin?tab=command` backed by `GET /api/admin/dispatches`.
- [x] Backend Endpoints: Added `getAllDispatches`, `getAllMechanics`, `toggleMechanicSuspension`, `getFinancialLedger` in `adminController.js` and wired in `adminRoutes.js`.
- [x] Fixed Mongoose Population Bug (3 Active Dispatches restored):
  - [x] Resolved `StrictPopulateError: Cannot populate path 'user' because it is not in your schema.` in `getAllDispatches` and `getFinancialLedger`.
  - [x] Corrected schema population path to `userId` and `mechanicId`, mapping `user: r.userId` and `mechanic: r.mechanicId` to correctly display active dispatches.
- [x] Zero-Scroll Responsive Design Overhaul:
  - [x] Removed tab bar horizontal scrollbar (`overflowX: 'auto'` / `whiteSpace: 'nowrap'`); applied `.admin-tab-bar-wrap` and mobile 2-column segmented pill grid (`<= 640px`).
  - [x] Removed fixed `minWidth: '780px'` from all admin tables; added `.admin-desktop-table-view` (fluid width >= 900px) and `.admin-mobile-card-view` (< 900px) rendering touch-optimized incident cards with zero horizontal scrolling.
- [x] Commit and push

---

### Day 26 — Monday, 15 September 2026
**Focus: Saved Vehicles Garage & Mechanic Earnings Ledger (Stitch Screens 7 & 13)**
- [x] Build `Screen 7: Customer History & Saved Vehicles / Garage` (directly in `client/src/pages/customer/HistoryPage.jsx` for `/history` & `/garage`):
  - [x] Saved vehicles fleet cards (make, model, year, registration plate, fuel type, category pill, primary default vehicle indicator).
  - [x] Cleaned header UI: Purged developmental `Stitch Screen 7 • Day 26` badge; retained clean `• Verified Garage` indicator.
  - [x] Vehicle category support (`car`, `suv`, `bike`, `scooter`, `other`) across database model, validation, modal select, and fleet badges.
  - [x] Interactive "Add Vehicle" modal upgraded with `CustomSelect` (100% Lucide SVG icons, zero emojis) and `noValidate` form suppression.
  - [x] Standardized `AlertModal`: Day 24/25 warning and error popup system extracted to `client/src/components/ui/AlertModal.jsx` with concise messages, type pills, and auto-focus target highlight.
  - [x] Set default vehicle action with automatic mutual exclusivity across all fleet cards.
  - [x] Delete vehicle action with intelligent fallback promoting remaining vehicle to default.
  - [x] Chronological past service timeline with mechanic, workshop, address, issue, and status pills.
  - [x] Direct "Download Tax Invoice" action linking to `/invoice/:id`.
- [x] Build `Screen 13: Mechanic Earnings & Performance Ledger` (directly in `client/src/pages/mechanic/EarningsPage.jsx` for `/mechanic/earnings`):
  - [x] 4 KPI Cards: Net Settled, In Process, Gross Revenue, Jobs Completed.
  - [x] Native SVG/CSS 7-day daily earnings bar chart with 0-fill vector bars and hover tooltip pills (no charting dependencies).
  - [x] Transparent gross-to-net financial breakdown matrix (GMV, base labor, parts, customer tips, platform fee, GST 18%, net payout).
  - [x] Weekly bank settlement batch history table with responsive mobile card layout.
  - [x] "View Receipt" & "Download Statement" modal with printable bank settlement disbursement dossier.
- [x] Dynamic Tax Invoice Integration (`client/src/pages/common/TaxInvoicePage.jsx`):
  - [x] Replaced static sample data with authoritative API data fetched via `requestAPI.getRequestById(id)`.
  - [x] Strict calculation of invoice amounts from authoritative fare breakdown fields (`laborCharge`, `partsCharge`, `platformFee`, `gst`, `finalFare`).
  - [x] IRDAI RSA insurance claim compliance and A4 printable CSS stylesheet preserved.
  - [x] Loading, error, and unauthorized access state cards.
- [x] Backend Endpoints & Security:
  - [x] Customer Vehicle CRUD: `GET /api/auth/vehicles`, `POST /api/auth/vehicles`, `PATCH /api/auth/vehicles/:vehicleId/default`, `DELETE /api/auth/vehicles/:vehicleId` with JWT user isolation.
  - [x] Duplicate registration plate prevention and default vehicle mutual exclusivity in `authController.js`.
  - [x] Mechanic Earnings Ledger: `GET /api/mechanics/earnings` in `mechanicController.js` registered strictly before `/:id` in `mechanicRoutes.js`.
  - [x] Truth-in-settlement: Mark weekly cycles as `PENDING_CYCLE` and `PENDING_BANK_BATCH` rather than fabricating historical bank transactions.
- [x] Verified via 8-test unit verification suite (`test_day26_controllers.js`) and frontend build (`vite build` in 541ms).

---

### Day 27 — Tuesday, 16 September 2026
**Focus: UI Standardization, Theme Hygiene & PWA Shell Integration**
- [x] Master Design System Standardization across `client/src/components/ui`:
  - [x] Standardized `Input.jsx` (Day 24 & Day 26 Standard): 44px touch compliance, `#F8FAFC` background, hairline `#CBD5E1` border, `#0F172A` focus halo (`rgba(15, 23, 42, 0.08)`), bold label with red asterisk, `var(--font-body)` typography, and Lucide vector icon support.
  - [x] Standardized `Card.jsx` (Day 24 & Day 26 Standard): Crisp `#FFFFFF` surface, hairline `#E2E8F0` border, 12px radius, ambient drop shadow `0 1px 3px rgba(15,23,42,0.04)`, `var(--font-body)` typography, and interactive hover elevation (`translateY(-2px)`).
  - [x] Standardized `CustomSelect.jsx`: Universal custom dropdown selector with strictly Lucide React vector icons (zero emojis / AI icons) matching master design system and `var(--font-body)`.
  - [x] Standardized `AlertModal.jsx`: Concise popup alert system for warnings and validation errors with animated pulse highlight and auto-focus target handling.
  - [x] Standardized `MobileContainer.jsx`: Responsive PWA viewport shell (480px centered mobile device frame on desktop, 100% fluid full-width on mobile with zero scrollbar bugs).
- [x] App-Level Layout & PWA Shell Architecture (`client/src/App.jsx`):
  - [x] Consolidated `ProtectedRoute.jsx`: Single authoritative RBAC guard handling session hydration, persona bouncing, dedicated admin login redirect, and strict KYC approval gates (`requireApprovedMechanic`).
  - [x] Universal `MobileLayout` Integration: Extended `MobileLayout` across **all** customer and mechanic routes (`/services`, `/book-mechanic`, `/request/confirm`, `/request/radar`, `/tracking/:id`, `/request/:id/bill`, `/history`, `/garage`, `/mechanic/kyc`, `/mechanic/dashboard`, `/mechanic/alert`, `/mechanic/nav/:id`, `/mechanic/job/:id`, `/mechanic/earnings`). Wide layout preserved strictly for desktop Admin HQ (`/admin/*`) and printable Tax Invoice (`/invoice/:id`).
- [x] PWA-Focused Mobile Responsiveness Overhaul:
  - [x] `HistoryPage.jsx`: Added safe mobile padding (`padding: 1.25rem 1rem 5.5rem 1rem`) clearing sticky bottom nav; tuned typography scale (`1.45rem`); converted `vehicleGrid` to fluid `repeat(auto-fill, minmax(260px, 1fr))` with `gap: 0.85rem`; capped `metaAddress` to `maxWidth: 240px` with ellipsis to eliminate horizontal overflow.
  - [x] `EarningsPage.jsx`: Configured touch-ergonomic 2x2 mobile KPI grid (`repeat(2, 1fr)`) with `0.65rem` gaps and compact metric tiles (`1.35rem`); compacted 7-day revenue bar chart gaps (`0.35rem`) to fit 375px–480px phone displays; enforced mobile settlement cards (`.admin-mobile-card-view`) inside `.mobile-device-card`.
  - [x] `index.css`: Added `.mobile-device-card .admin-desktop-table-view { display: none !important; }` and `.mobile-device-card .admin-mobile-card-view { display: flex !important; }` for reliable mobile rendering inside the desktop PWA shell frame.
- [x] Universal Fixed Bottom Navigation Bar (`client/src/components/layout/BottomNav.jsx`):
  - [x] Enabled dual-role navigation supporting both Mechanic Partners and Customer/Driver personas.
  - [x] Mechanic Tabs: Shift Dashboard (`/mechanic/dashboard`), Earnings Ledger (`/mechanic/earnings`), and Partner Account Drawer (workshop name, KYC status badge, document link, and Log Out).
  - [x] Customer Tabs: Home Services (`/services`), Activity/Garage (`/history`, with active booking pulse dot), and Customer Account Drawer (profile, wallet, and Log Out).
  - [x] Permanently fixed bottom navigation across all active customer and mechanic pages without route suppression.
  - [x] Configured desktop PWA shell alignment in `index.css` (`.bottom-nav-fixed-bar`: 100% full width on `<=640px`, centered 480px with 16px top radius on `>640px`).
- [x] Theme Hygiene & Typography Unification:
  - [x] Replaced all hardcoded `Inter` font declarations across UI primitives and pages with `var(--font-body)` (`Plus Jakarta Sans`).
  - [x] Cleaned obsolete `#2563EB` blue in `EmergencySosModal.jsx` and standardized status pills in `Badge.jsx` and `PulseDot.jsx`.
- [x] Verification & Quality Assurance:
  - [x] `npm run build` compiled 1,996 modules in **650ms** with 0 errors.
  - [x] Backend syntax verified via `node -c` on all controllers, middleware, and route modules.
  - [x] Rate limit threshold raised and `/api/admin/*` exempted to eliminate HTTP 429 errors.
  - [x] All changes preserved strictly local for browser review (0 unapproved commits/pushes).

---

## SPRINT 4 — Google Maps, Real-Time Tracking & In-App Handshake PIN (Week 6–7: 17 Sep – 1 Oct)

### Day 28 — Wednesday, 17 September 2026 *(Guide Review Day)*
**Focus: Google Maps Integration & Nearby Radar (Stitch Screen 4)**
- [x] Configure Google Maps JavaScript API integration in existing architecture (`client/src/services/locationService.js`):
  - [x] Support both `VITE_GOOGLE_MAPS_KEY` and `VITE_GOOGLE_MAPS_API_KEY` environment variables dynamically with zero hardcoding.
  - [x] Resilient dual-engine fallback: If key or quota is restricted, gracefully switches to interactive vector radar canvas while preserving full mechanic discovery, marker selection, and booking.
- [x] Build `Screen 4: Finding Nearby Mechanics Radar` (directly in `client/src/pages/customer/RadarPage.jsx`):
  - [x] Interactive vector map canvas centered on customer's live GPS coordinates via `LocationContext` with high-accuracy browser geolocation.
  - [x] Distinctive customer GPS location marker (pulsing blue location pin with white border and radial halo).
  - [x] 5 km radius geographic circle overlay (`google.maps.Circle` with 5000m radius, `#10B981` fill and `#059669` hairline boundary).
  - [x] Animated concentric sonar ripples (1km, 3km, 5km pulses) and 360° rotating radar sweep beam (`@keyframes radarPulse`, `@keyframes radarSweep`) respecting `prefers-reduced-motion`.
  - [x] Non-blocking overlay architecture (`pointer-events: none`) ensuring map drag, zoom, and marker clicks remain 100% interactive.
  - [x] Real nearby mechanic discovery via `GET /api/mechanics/nearby` with coordinates, distances, and status filtering.
  - [x] Live status badges: "Scanning certified mechanics within 5 km..." and "N certified partners pinging in 5 km".
  - [x] Informative states: GPS locating indicator, permission denied banner with retry, empty state when 0 mechanics within 5km, and manual re-scan button.

---

### Day 29 — Thursday, 18 September 2026
**Focus: Mechanic Map Markers, Trust Badges & Direct Dispatch**
- [x] Trust-Score-Colored Map Markers (`getTrustCategory` in `RadarPage.jsx`):
  - [x] Strict threshold enforcement matching Day 29 specification:
    - [x] Emerald Green (`#16A34A`): Trust Score > 4.00 ("Highly Trusted & Verified")
    - [x] Amber (`#D97706`): Trust Score 2.50 through 4.00 inclusive ("Standard Verified")
    - [x] Deep Slate / Muted (`#64748B`): Trust Score < 2.50, null, or unrated ("Probationary")
  - [x] Boundary value accuracy: 4.01 -> Emerald, 4.00 -> Amber, 2.50 -> Amber, 2.49 -> Muted.
  - [x] High-DPI custom vector SVG marker pins rendered dynamically on Google Maps with selected state elevation.
- [x] Slide-Up Mechanic Details Bottom Sheet:
  - [x] Responsive ergonomics: Slides up smoothly from bottom on mobile (clearing bottom navigation); compact elevated card on desktop.
  - [x] Displays: Mechanic display name, workshop/garage name, verified badge (`VERIFIED PARTNER ✓`), trust score pill, genuine star rating with review count, distance in km, and speed-based urban ETA forecast (`~8-12 mins`).
  - [x] Verified skills tags and quick close/deselect action.
- [x] Direct Targeted Booking Action:
  - [x] Direct booking button targeting the selected mechanic via `POST /api/requests` with authoritative `mechanicId`.
  - [x] Backward-compatible payload integration: Preserves vehicle snapshot, breakdown issue, urgency level, and upfront itemized fare.
  - [x] Frontend anti-duplicate submission lock with animated spinner (`isBooking` state) and instant toast feedback.
  - [x] Seamless post-booking navigation directly to `/tracking/:id` with active booking localStorage persistence.
- [x] Authoritative Backend Security & Validation:
  - [x] Extended `validateCreateRequest` with optional `mechanicId` MongoId validator in `validationMiddleware.js`.
  - [x] Backend eligibility verification in `requestController.js`: Enforces that target mechanic exists, has `verificationStatus === 'approved'`, `isVerified === true`, `isOnline === true`, and `isOnDuty === false`.
  - [x] Direct assignment: Sets `mechanicId = target._id`, `broadcastedTo = [target._id]`, and returns targeted dispatch confirmation.
- [x] Full Verification: Verified via frontend `npm run build` (393ms), lint checks, and automated HTTP/API integration tests.

---

### Sprint 4 Refinement (Post-Day 29) — BottomNav Funnel Management, Universal Scrolling & 5km Copy Cleanup
**Focus: Viewport Unblocking, Fluid Multi-Device Scrolling & Professional Nearby Copy**
- [x] Bottom Navigation Bar Funnel Management (`client/src/components/layout/BottomNav.jsx`):
  - [x] Suppressed `<BottomNav />` on transactional booking, navigation, and repair HUD routes (`/book-mechanic`, `/request/confirm`, `/request/radar`, `/tracking/:id`, `/mechanic/alert`, `/mechanic/nav/:id`, `/mechanic/job/:id`, `/invoice/:id`, and `/request/:id/bill`).
  - [x] Guaranteed 100% full-screen visibility and zero overlay interference for bottom CTAs (e.g. "Next: Select Problem", "Proceed to Confirmation", "Accept Dispatch", "Verify Handshake PIN").
  - [x] Preserved navigation on persistent dashboard views (`/services`, `/history`, `/garage`, `/mechanic/dashboard`, `/mechanic/earnings`, `/mechanic/kyc`).
- [x] Viewport Hierarchy & Universal Scrolling Overhaul:
  - [x] `BookMechanicPage.jsx`: Streamlined `appContainer` and `screenWrapper` to avoid nested card clipping; pinned `bottomTray` with `position: sticky; bottom: 0; zIndex: 50` so "EST. TOTAL" and "Next" buttons remain anchored cleanly above scroll content.
  - [x] `App.jsx`: Updated `styles.mainContent` with `minHeight: 0; width: 100%` ensuring flex child layouts shrink and scroll naturally across all viewports.
  - [x] `DashboardPage.jsx`: Removed redundant duplicate `<nav style={styles.bottomNavWrapper}>` that was creating stacked bottom navigation bars.
- [x] Frontend 5km Advertisement Sanitization:
  - [x] `RadarPage.jsx`: Updated title to `"Nearby Mechanic Radar"`, status pill to `"Searching nearby verified mechanics..."`, partner count to `"N verified partner(s) found nearby"`, empty state to `"No Verified Mechanics Available Nearby Right Now"`, and metric labels to `"Local Service Area"` and `"Nearby"`.
  - [x] `DashboardPage.jsx`: Updated duty telemetry strip to `"Radar Active • Listening for nearby roadside breakdown requests"`.
  - [x] `LocationModal.jsx`: Updated description to `"RapidFix locates verified mechanics near your breakdown spot and guides emergency flatbeds to your exact highway position."`.
- [x] **Post-Day 29 Refinement 2: Clean Radar Map, Reference-Inspired Ripple Animation & 100% Database-Driven Data**:
  - [x] **Removed Green Shade & Conic Sweep**: Completely purged `google.maps.Circle` (5000m green overlay) and `.radarSweepBeam` (conic green rotating triangle cone) from `RadarPage.jsx`.
  - [x] **Modern Concentric Ripple Searching Hero**: Implemented soft, concentric ripple pulse animation (`@keyframes modernPulseRipple` in `index.css`) with center vehicle badge (`Car`, `Bike`, or `Wrench` based on DB vehicle category).
  - [x] **100% Database-Driven Display (Zero Hardcoded Mock Strings)**:
    - [x] Service details resolved dynamically from MongoDB `ServiceRequest` document (`activeDatabaseRequest?.serviceTitle` / `issueType` / `issueDescription`).
    - [x] Vehicle details resolved from MongoDB request snapshot or customer's saved vehicles garage (`authAPI.getSavedVehicles()`).
    - [x] Estimated fare resolved strictly from MongoDB fare breakdown (`activeDatabaseRequest?.fare?.estimatedFare`).
    - [x] Mechanic details (name, shopName, trustScore, distance in km, skills) loaded directly from MongoDB `GET /api/mechanics/nearby`.
  - [x] **Live Interactive "Cancel Search" Action**: Dispatches cancellation to MongoDB backend (`requestAPI.updateStatus(activeId, 'cancelled')`), purges active booking state, and cleanly redirects user back to `/services`.
- [x] **Post-Day 29 Refinement 3: Unified Single-Map Architecture (Zero Redundancy & Zero Scroll)**:
  - [x] **Eliminated Dual Map/Radar Redundancy**: Removed the separate upper ripple card box that duplicated the spatial radar representation.
  - [x] **Single Google Map Centerpiece**: Made the real Google Map the sole spatial centerpiece with a generous 320px viewport.
  - [x] **GPS Concentric Pulse on Real Map**: Embedded the multi-ring concentric ripple beacon directly into the customer's GPS blue marker SVG on Google Maps.
  - [x] **Animated Pulse Rings & Live Telemetry ON THE MAP ONLY**: Integrated the concentric soft blue pulse rings with central vehicle badge (`[🛵]` / `[🚗]`) and glassmorphic status card (`"Connecting with nearby mechanics..."`, `"Searching around Sharavathi Hostel..."`) directly inside the Google Map canvas without creating a second box.
  - [x] **Consolidated Live Telemetry & Database Job Tray**:
    - [x] Live dispatch status header (`Broadcasting` with real pulse dot).
    - [x] Real database fields: Requested Service, Estimated Fare in emerald green, Vehicle on Record with category icon (`Car`/`Bike`) & plate badge, and 5 km target radius.
    - [x] Dedicated `[Cancel search]` action.
  - [x] **Zero Vertical Scrolling Needed**: Map, active telemetry, job snapshot, cancel button, and empty retry/explore actions fit naturally in a single mobile screen view.
- [x] **Post-Day 29 Refinement 4: Radar Pulse Rings Persistence & Visual Continuity Fix**:
  - [x] **Root Cause Identified**: `fetchNearbyMechanics` against local MongoDB (`localhost:5000`) returned in under 15 milliseconds. Because the searching overlay was conditioned on `{isScanning && ...}`, `isScanning` became `false` instantly upon load, unmounting the animated ripple rings and vehicle badge in 15ms before the user could see it, leaving only the static map and `0 verified partners found nearby`.
  - [x] **Continuous Broadcast Pulse Overlay**: Updated overlay render condition to `{(!selectedMechanic || isScanning) && (...)` so the concentric soft blue expanding pulse waves and central vehicle badge (`[🚗]` / `[🛵]`) remain continuously active and pulsing over the map while searching / broadcasting.
  - [x] **Realistic Radar Sweep Timing**: Added minimum sweep duration (2.2 seconds) to `fetchNearbyMechanics` so manual "Re-scan" and initial scan sweeps provide visible radar rotation feedback.
  - [x] **Dynamic On-Map Telemetry Card**: Displays `"Connecting with nearby mechanics..."` and `"Searching around [address]"` when scanning/searching, and updates to `"${mechanics.length} Verified Partners Discovered Nearby"` when partners are detected.
  - [x] **Active Top Status Pill**: Replaced pessimistic `"0 verified partners found nearby"` with `"Live Radar Active • Broadcasting Signal (5 km)"`.
  - [x] **Wave Ripple Keyframes Upgrade**: Upgraded `@keyframes modernPulseRipple` to scale from 0.9 to 3.2 with 3 soft blue concentric rings and staggered delays (0s, 0.8s, 1.6s).
- [x] **Post-Day 29 Refinement 5: Theme Design Color Restoration & Coordinate-Locked Google Maps OverlayView**:
  - [x] **Strict Theme Color Restoration**: Completely eliminated `#2563EB` and `rgba(37, 99, 235, ...)` across all files. Replaced with RapidFix Master Theme tokens:
    - [x] Vehicle Icon Circle: Pure white background (`#FFFFFF`), Midnight Slate Navy border (`#0F172A`), and Midnight Slate Navy vehicle icon (`#0F172A`).
    - [x] Ripple Wave Rings: Midnight Slate Navy translucent waves (`rgba(15, 23, 42, 0.40)`, `rgba(15, 23, 42, 0.25)`) and Emerald Green status accents (`rgba(16, 185, 129, 0.45)`).
    - [x] Customer Marker SVG: Updated to Midnight Slate Navy (`#0F172A`) with Emerald Green center dot (`#10B981`).
    - [x] Snapshot Row & Badges: Target Radius and Broadcasting status badge updated to `#0F172A` and `#10B981`.
  - [x] **Geographically Locked Animation (`GpsRadarOverlay` via `google.maps.OverlayView`)**:
    - [x] Replaced the screen-centered HTML flexbox with a native Google Maps `OverlayView` (`projection.fromLatLngToDivPixel(customerLatLng)`).
    - [x] Portaled the vehicle badge and expanding concentric pulse waves via `createPortal` directly into the map pane.
    - [x] When zooming in, zooming out, or panning the map, the vehicle badge and animated ripple waves **stay 100% anchored to the customer's GPS coordinates** on the road.
    - [x] Repositioned the live status telemetry badge (`mapTelemetryCard`) as a bottom-centered viewport HUD overlay (`bottom: 44px, left: 50%`) so it is always easy to read regardless of map pan.
- [x] **Post-Day 29 Refinement 6: Single Unified Top Status Pill & Map De-cluttering (Option 1)**:
  - [x] **Eliminated Dual-Badge Clutter**: Completely removed the bottom dark card (`mapTelemetryCard`) that previously displayed `"Connecting with nearby mechanics..."`. The entire lower map surface is now 100% open, airy, and unobstructed.
  - [x] **Single Dynamic Top Status Pill (`styles.floatingScanPill`)**:
    - [x] While searching / broadcasting (0 mechanics): Displays `"Searching certified mechanics nearby..."` with animated emerald pulse dot.
    - [x] While re-scanning: Displays `"Scanning 5 km radius for certified mechanics..."`.
    - [x] When mechanics are detected: Automatically updates to `"${mechanics.length} Verified Mechanic(s) Found • Tap pin to book"`.
  - [x] **Centered Ergonomic Styling**: Updated `floatingScanPill` with `justifyContent: 'center'`, `backdropFilter: 'blur(8px)'`, and `border: 1px solid rgba(255, 255, 255, 0.1)`.
- [x] **Post-Day 29 Refinement 7: Purged Redundant Empty Card for True Zero-Scroll Ergonomics**:
  - [x] **Eliminated Contradictory Empty State**: Removed the obsolete dashed card (`styles.emptyCard`) that previously displayed *"No Verified Mechanics Available Nearby Right Now"*.
  - [x] **Resolved Workflow Conflict**: Purged the confusing message telling the user to "submit an emergency broadcast request" when their request is already in active `Broadcasting` status in MongoDB.
  - [x] **Consolidated Duplicate CTAs**: Removed redundant "Scan Again" and "Explore Services" buttons, relying on the unified top "Re-scan" header button and the live tray "Cancel search" action.
  - [x] **Zero-Scroll Mobile Layout Achieved**: The entire customer radar interface (Header, Address bar, Google Map with pinned pulse rings, and active dispatch tray) now fits completely within a single mobile viewport with zero vertical scrolling required.
- [x] **Post-Day 29 Refinement 8: Sticky Bottom Navigation Bar Re-enabled on Radar Screen**:
  - [x] **Re-enabled `<BottomNav />` on `/request/radar`**: Removed `/request/radar` from `fullScreenFlowRoutes` in `BottomNav.jsx`, docking the persistent bottom navigation bar (Home/Services, Activity/Garage, Account) stickily at the bottom.
  - [x] **Active Tab Synchronization**: Updated `isActivity` condition to include `/request/radar`, properly highlighting the Activity tab with the live green booking beacon dot (`hasActiveBooking`).
  - [x] **Zero Overlap Guarantee**: Verified `paddingBottom: '5rem'` (~80px) on `RadarPage.jsx` container, ensuring the 58px sticky bottom bar sits cleanly beneath the `Cancel search` button without obscuring any dispatch content.
- [x] **Post-Day 29 Refinement 9: Real Road-Route Driving ETA Implementation & Verification**:
  - [x] **Purged Heuristic ETA Formula**: Completely removed the synthetic formula `Math.max(5, Math.round((selectedDistance / 25) * 60) + 3)` from `RadarPage.jsx`, ensuring no fabricated fixed speeds or arbitrary buffers are displayed.
  - [x] **Secure Backend Route Endpoint (`GET /api/mechanics/route-eta`)**:
    - [x] Added `validateRouteEtaQuery` in `server/middleware/validationMiddleware.js` enforcing float coordinate bounds on origin and destination.
    - [x] Implemented `getRouteEta` controller in `server/controllers/mechanicController.js` calling Google Directions API server-side with key protection, extracting traffic-aware duration (`leg.duration_in_traffic || leg.duration`) and road distance.
    - [x] Mounted `GET /api/mechanics/route-eta` with JWT protection in `server/routes/mechanicRoutes.js`.
    - [x] Handled identical coordinates (< 10m) and error handling gracefully without redundant API calls.
  - [x] **Client Routing Service Layer (`client/src/services/`)**:
    - [x] Added `mechanicAPI.getRouteEta` in `api.js`.
    - [x] Implemented `normalizeCoordinates(coord)` in `locationService.js` to eliminate coordinate inversion across `{ lat, lng }` vs GeoJSON `[lng, lat]`.
    - [x] Implemented multi-tier `getDrivingRouteEta` in `locationService.js` (backend primary, client-side `google.maps.DirectionsService` fallback).
  - [x] **Radar Screen Integration (`RadarPage.jsx`)**:
    - [x] Connected Metric 3 in bottom sheet to real road-route ETA with loading spinner (`Calculating route…`), valid road arrival (`~X min by road`), and error handling (`ETA unavailable`).
    - [x] Metric 2 clearly labeled as `Straight-line radius` to avoid customer confusion with driving distance.
    - [x] Implemented memoization caching (`routeEtaCacheRef`) and async race-condition prevention (`activeEtaRequestIdRef`).
  - [x] **Tracking Screen Integration (`TrackingPage.jsx`)**:
    - [x] Replaced static prototype text (`ETA 8 Mins`) with dynamic road-route ETA computed from assigned mechanic GPS and breakdown location.
    - [x] Displays truthful statuses: `Calculating route…`, `Waiting for mechanic location`, `Repair Completed`, or `Job Cancelled`.
  - [x] **Bug Fix**: Restored missing `*/` JSDoc comment closure in `locationService.js` resolving `ReferenceError: googleMapsPromise is not defined`.
  - [x] **Quality Assurance & Verification**:
    - [x] `npm run build`: Compiled 1,996 modules in **391ms** with 0 errors.
    - [x] `npm run lint`: Finished with 0 errors across 48 files.
    - [x] Backend syntax: `node -c server.js` exit code 0.
    - [x] Live API verification: `GET /api/mechanics/route-eta` returned `200 OK` with 31 mins / 8.3 km road route.
  - [x] **Git Commit & Push**:
    - [x] Commit: `3dbc07d` (`feat(day28-29): implement nearby mechanic radar, real road-route ETA, targeted dispatch, and zero-scroll mobile ergonomics`).
    - [x] Remote: Pushed cleanly to `origin/main` (`https://github.com/SVM3116/rapidfix.git`).

---

### Day 30 — Friday, 19 September 2026
**Focus: Socket.IO Client Setup**
- [x] Create `client/src/services/socket.js` (Socket.IO client singleton):
  - [x] Shared singleton client instance (`getSocket`, `connectSocket`, `disconnectSocket`) resolving backend URL from `VITE_SOCKET_URL`.
  - [x] Automatic JWT handshake on connection via `socket.io-client` auth payload (`auth: { token }`).
  - [x] Handled connection, disconnection, error handling, and reconnection lifecycle with exponential backoff.
  - [x] Managed Socket.IO room subscriptions (`joinRequestRoom`, `leaveRequestRoom`) with automated room recovery upon network reconnects.
  - [x] Integrated with `AuthContext.jsx` for clean lifecycle binding on login, logout, and token hydration.

---

### Day 31 — Monday, 22 September 2026
**Focus: Real-Time Mechanic Location (Backend)**
- [x] Implement Socket.IO room lifecycle in `server/socket/socketHandlers.js`:
  - [x] Strict JWT authentication handshake middleware verifying token signature and MongoDB user identity.
  - [x] Server-side room join authorization on `join_request_room`: validates MongoDB request, confirms user is assigned customer, assigned mechanic, or admin, and enforces active job status.
  - [x] Handle mechanic emitting real GPS location updates every ~5 seconds (`mechanic_location_update`):
    - [x] Strict role verification (only role: `mechanic` can broadcast location).
    - [x] Coordinate range validation: latitude `[-90, 90]`, longitude `[-180, 180]`, finite numbers.
    - [x] Rate limiting: ~3s throttle window per socket to optimize network bandwidth.
    - [x] Verification that active job is currently assigned to this mechanic in MongoDB.
  - [x] Persist latest GeoJSON coordinates to `Mechanic` model (`currentLocation` and `lastLocationAt`).
  - [x] Secure room-scoped broadcast: emits `customer_location_stream` and `mechanic_location_update` exclusively to `request_${requestId}` room.
  - [x] Connected customer live tracking (`TrackingPage.jsx`) to live location stream and dynamic route ETA updates with zero visual redesign.
  - [x] Connected mechanic turn-by-turn HUD (`NavigationPage.jsx`) to genuine GPS acquisition and 5-second broadcast pulse.
  - [x] Automated test suite in `server/test-socket-auth.js` verifying 9/9 security and negative authorization assertions.

---

### Day 32 — Tuesday, 23 September 2026
**Focus: Customer Live Tracking & In-App Handshake PIN (Stitch Screen 5 + Quick Chat)**
- [x] Build `Screen 5: Customer Live Tracking & Handshake PIN Display` (`client/src/pages/customer/TrackingPage.jsx`):
  - [x] Real Google Maps canvas with live moving mechanic marker along road route polyline and real-time ETA countdown (>100m refresh threshold).
  - [x] 5-stage milestone progress bar: `Assigned` → `En Route` → `Arrived` → `In Progress` → `Completed`.
  - [x] **In-App Dynamic PIN Handshake**: Server-generated random 4-digit PIN generated securely at request creation/acceptance, visible strictly on customer device, and verified physically upon mechanic arrival (zero hardcoding of 4829).
  - [x] **100% Real Database Mechanic Profile**: All details (mechanic name, shop name, verified status, true ratings/trustScore, real total jobs count, registered vehicle & plate) populated strictly from MongoDB with zero fake fallbacks.
  - [x] **Universal Call Action & Dial Modal**: Works seamlessly on all devices (mobile, tablet, desktop responsive mode) with direct phone dialer launch and an in-app Call Partner modal with one-tap dial and phone copy.
  - [x] **Clean Interface Layout**: Permanently removed "Need help?" and "Cancel request" footer links, and removed hardcoded "RF-4829" badge from the header.
  - [x] Emergency SOS trigger button integrated with `EmergencySosModal`.
  - [x] **Automatic Screen Transition**: `RadarPage.jsx` joins Socket.IO room `request_${requestId}`, listens for `request_status_updated`, and auto-navigates customer to `/tracking/:id` upon mechanic acceptance with 3-second heartbeat polling fallback.
  - [x] **Dynamic Map Mount & Lifecycle Resilience**: Resolved blank canvas bug using reactive callback ref (`mapElement`) and state-driven `mapInstance`, eliminating manual browser refresh dependency. Pre-seeded active booking from cache/route state for instant loading without unmounting.
  - [x] **Animated Mechanic-Themed Service Marker**: Replaced generic black navigation triangle with an animated crossed combination wrench & screwdriver tool badge, dual expanding SVG SMIL telemetry radar rings, and dynamic vehicle heading indicator.
  - [x] **Operational Rate Limiting Architecture**: Segregated operational and real-time telemetry routes from IP throttling (`server/middleware/rateLimitMiddleware.js`) with full localhost multi-tab developer bypass.
  - [x] **Elimination of Dashboard Burst Traffic**: Resolved 20 req/s loop in `DashboardPage.jsx` by decoupling `updateUser` context updates and stabilizing lifecycle hooks.
- [x] Commit and push (Verified & pushed to GitHub main)

---

### Day 33 — Wednesday, 24 September 2026 *(Guide Review Day)*
**Focus: Emergency Dispatch Alert Modal (Stitch Screen 10)**
- [x] Build `Screen 10: Emergency Dispatch Alert Modal` (`client/src/components/mechanic/DispatchAlertModal.jsx`):
  - [x] Full-screen modal triggered by `job_assigned` and `new_service_request` Socket.IO events.
  - [x] 2-minute (120s) circular countdown timer bar with dynamic color stages (Green > 60s, Amber 20–60s, Red ≤ 20s) and non-blocking Web Audio emergency chime.
  - [x] Customer breakdown summary: 100% database-driven auto-expanding breakdown services (dynamic serial numbering 1 to N), vehicle snapshot with category & registration plate badge, exact driving distance, and road duration telemetry.
  - [x] Guaranteed minimum payout figure: 100% database-driven net labor payout (`dispatch.minimumPayout || dispatch.laborCharge`) with transparent GST and platform fee breakdown.
  - [x] Action buttons: "Accept Job & Start Navigation" (`PATCH /api/requests/:id/accept`) and "Decline (Pass to Next Partner)" (`PATCH /api/requests/:id/decline`).
- [x] On Accept: atomic state machine update in MongoDB (`status: 'accepted'`), join socket room `request_${requestId}`, and launch Turn-by-Turn Navigation (`/mechanic/nav/:id`).
- [x] **Day 33 Refinements & PWA Mobile Architecture**:
  - [x] **Full-Screen Google Maps Driving Route**: Displays native turn-by-turn driving route polyline connecting mechanic GPS to customer breakdown coordinates with fitted bounds.
  - [x] **PWA Viewport Scroll Lock**: Pinned viewport (`height: 100vh`, `overflow: hidden`, `touch-action: none`) eliminating the mobile scroll gap and keeping the top navbar locked.
  - [x] **Decoupled Vehicle Spotting Lightbox**: Top-level inspection overlay (`zIndex: 9999`) with click isolation preventing map zooming during inspection.
  - [x] **Auto-Expanding Services List**: 100% database-derived from `issueDescription`, auto-adjusting height without scrollbars so all requested services are visible simultaneously at a single glance with zero hardcoding.
  - [x] **Automated Concurrency Test Suite**: `server/test-day33-dispatch.js` verifying 20/20 test assertions (atomic accept, 409 conflict on race conditions, decline persistence, and exclusion-based reassignment).

---

### Day 34 — Thursday, 25 September 2026
**Focus: Turn-by-Turn Navigation & Handshake PIN Stopwatch (Stitch Screens 11 & 12)**
- [x] Build `Screen 11: Mechanic Turn-by-Turn Navigation & Route Tracking` (`client/src/pages/mechanic/NavigationPage.jsx`):
  - [x] Full-screen navigation HUD with turn instructions, distance remaining, and route polyline
  - [x] Ergonomic bottom action dock with "Start Navigation in Google Maps" and "I Have Arrived at Location" action button updating status to `arrived`
  - [x] Authoritative `en_route` status transition on navigation start, broadcasting to customer tracking via Socket.IO
  - [x] Arrival state with physical 4-digit arrival PIN keypad and customer vehicle photo/plate inspection
  - [x] Deduplicated call/message buttons into single authoritative sticky header action
  - [x] Structured breakdown location tile with landmark hierarchy and direct Google Maps launch
- [x] Build `Screen 12: Handshake PIN Verification & Active Repair Stopwatch` (`client/src/pages/mechanic/ActiveRepairPage.jsx`):
  - [x] Numeric 4-digit PIN input prompt: "Ask customer for the 4-digit Handshake PIN"
  - [x] Verification hook calling `PATCH /api/requests/:id/status` ('in_progress') with zero bypasses
  - [x] Success banner: `PIN MATCHED & VERIFIED ✓` (HANDSHAKE PIN VERIFIED • REPAIR IN PROGRESS)
  - [x] Live repair stopwatch clock (`00:14:35`) measuring active job duration from `inProgressAt`
  - [x] Consumable parts and extra service adder modal with instant price update
  - [x] Structured Breakdown Location Tile with landmark parsing, deduplication, and MapPin badge
  - [x] Removed developer advertisement badges and redundant stopwatch/customer badges
  - [x] "Complete Repair & Finalize Bill" action button updating status to `completed` and prompting final invoice generation
- [x] Customer In-Progress Experience Upgrade (`client/src/pages/customer/TrackingPage.jsx`):
  - [x] Replaced obsolete map, PIN box, and canned quick messages with "Option 1: Live Transparent Repair HUD"
  - [x] Live synchronized labor duration meter, parts ledger, transparent running bill tally, and roadside safety advisory
  - [x] Automatic seamless redirection to BillPage on job completion
- [x] **Day 34 Post-Implementation Architectural Refinements & Theme Corrections**:
  - [x] **Real-Time Consumables & Extra Services Customer Consent Engine**:
    - [x] Interactive parts addition modal in `ActiveRepairPage.jsx` calling `POST /api/requests/:id/parts`.
    - [x] Live pop-up approval modal on `TrackingPage.jsx` triggered instantly via Socket.IO (`part_approval_requested`).
    - [x] Real-time customer Approve/Decline actions (`PATCH /api/requests/:id/parts/:partId/approval`) broadcasting `part_approval_resolved` and updating MongoDB atomically.
    - [x] Synchronized running parts ledger on both customer and mechanic screens.
  - [x] **Customer Consent Completion Lockout & Safety Gate**:
    - [x] Disabled "Complete Repair & Finalize Bill" with `<Lock />` icon while parts remain pending customer approval (`hasPendingParts`).
    - [x] Added informational banner preventing mechanics from finalizing invoices without explicit customer authorization.
  - [x] **Harmonized Dynamic Tax & Payout Calculation Engine**:
    - [x] Unified bill formulas across `ActiveRepairPage.jsx`, `TrackingPage.jsx`, `BillPage.jsx`, and backend `requestController.js`.
    - [x] Dynamic platform tech fee (Bike: 7%, Scooter: 8%, Car: 10%, SUV: 12%) and statutory 18% GST.
    - [x] Transparent mechanic net take-home calculation deducting 15% platform commission.
  - [x] **Design System Brand Palette Restoration & Theme Hygiene**:
    - [x] Purged off-brand blues (`#2563EB`, `#EFF6FF`, `#DBEAFE`) in `TrackingPage.jsx` part approval modal; restored neutral `#F8FAFC`, border `#E2E8F0`, and muted slate eyebrow `#64748B`.
    - [x] Enforced strict brand palette rules across all buttons and badges (Midnight Navy `#0F172A`, Emerald Green `#16A34A`, Crimson `#DC2626`).
  - [x] **Runtime Stability & Zero-Regression Bug Fixes**:
    - [x] Fixed `ReferenceError: partsSubtotal is not defined` in `ActiveRepairPage.jsx` by linking to `approvedPartsSubtotal`.
    - [x] Resolved truncated bracket syntax error in `TrackingPage.jsx`.
- [x] Commit and push (Day 34 Complete — Commit `81c8122` pushed to origin/main) ✅

---

### Day 35 — Friday, 26 September 2026
**Focus: Itemized Bill, 5-Dimension Rating & Tax Invoice Dossier (Stitch Screen 6 & Tax Invoice)**
- [x] Build `Screen 6: Itemized Bill & 5-Dimension Rating Review` (`client/src/pages/JobReview.jsx` / `client/src/pages/customer/BillPage.jsx`):
  - [x] Transparent bill breakdown: Base service fee, extra consumables, GST, platform fee, total amount
  - [x] Quick tip selector (₹20, ₹50, ₹100, custom)
  - [x] 5-dimension rating review: Overall Star Rating (1–5), Punctuality, Work Quality, Politeness, Pricing Transparency
  - [x] Text feedback comment box calling `POST /api/requests/:id/rate`
- [x] Build `Printable A4 IRDAI Tax Invoice Dossier` (Direct Client-Side A4 PDF Generation in `client/src/utils/generateInvoicePdf.js` replacing `TaxInvoice.jsx`):
  - [x] Official GST & IRDAI insurance reimbursement compliant invoice format
  - [x] Tax invoice number, SAC code (998714 - Maintenance & repair services) / HSN code (401699), customer details, mechanic GSTIN, line-item pricing, digital verification QR code, and print/PDF download action
  - [x] Direct native PDF download via `pdf-lib` permanently eliminating clunky mobile print sheets, browser address headers, and hardcoded mock data
- [x] **Day 35 Post-Implementation Architectural Refinements & Enhancements**:
  - [x] **Option B Customer-Driven Payment State Machine & Handshake Protocol**:
    - [x] Enforced `payment_pending` intermediate state when mechanic taps "Finish Repair & Request Settlement" without prematurely closing the order.
    - [x] Authoritative backend financial calculation via `financialService.js` (RF-FIN-01 canonical invariant).
    - [x] Real-time dual-channel Socket.IO emission (`payment_confirmed`, `payment_mode_selected`, `request_status_updated`) with `payment_pending` and `completed` room whitelisting.
    - [x] Mode A (Simulated UPI): Dynamic QR code, mock banking intents (Google Pay, PhonePe, Paytm), and instant clearance confirmation.
    - [x] Mode B (Physical Cash Handover): Cash handover shield, exact note guidance, and mechanic confirmation endpoint (`PATCH /api/requests/:id/confirm-payment`).
    - [x] Gated transition: Rating review and invoice access strictly locked until payment settlement is verified by backend.
  - [x] **Progressive 3-Step Mobile Customer Workflow (`client/src/pages/customer/BillPage.jsx`)**:
    - [x] Single-action focus per step (Step 1: Payment Settlement → Step 2: 5D Review → Step 3: Completion Dossier & Download).
    - [x] Partner tip passed through 100% without platform fee deductions.
  - [x] **Mechanic Shift Completion & Payout Dossier (`client/src/pages/mechanic/ActiveRepairPage.jsx`)**:
    - [x] Dedicated post-repair view replacing active repair workspace and stopwatch upon job settlement.
    - [x] Immediate termination of background timer interval on `payment_pending` and `completed`.
    - [x] Complete removal of active stopwatch from completion screen.
    - [x] Full-width mobile action button `[ 🚗 Ready for Next Dispatch ➔ ]` eliminating text wrapping on narrow screens.
    - [x] Standardized 2-decimal tabular number formatting across all monetary figures.
  - [x] **100% Dynamic Client-Side PDF Generation (`client/src/utils/generateInvoicePdf.js`)**:
    - [x] Zero hardcoded values: dynamically renders customer, vehicle, location, mechanic, line items, taxes, and digital verification seal.
    - [x] WinAnsi-safe ISO currency formatting (`INR XXX.XX`) eliminating standard font encoding crashes.
    - [x] Direct native download integrated on Mechanic Shift Dossier, Customer Step 3 Summary, Customer History (`HistoryPage.jsx`), and Admin Operations Center (`AdminOverviewPage.jsx`).
    - [x] Removed obsolete `TaxInvoicePage.jsx` and `TaxInvoice.jsx` route and components.
  - [x] **Verification & Suite Compliance**:
    - [x] Option B integration test suite (`test_option_b_workflow.js`): 4/4 assertions passed.
    - [x] RF-FIN-01 financial test suite (`test_financial_suite.js`): 7/7 assertions passed.
    - [x] Frontend production build (`npm run build`): 0 errors.
- [x] Commit and push (Day 35 Complete — Commit `33bae27` pushed to origin/main) ✅

---

### Day 36 — Monday, 29 September 2026
**Focus: Citywide Dispatches Matrix (Stitch Screen 16), Resilient Routing & Unified Hybrid Admin Portal Redesign**
- [x] Integrate Google Maps DirectionsService & Resilient Routing (`client/src/services/locationService.js`):
  - [x] Dynamic real-time driving ETA calculation via client-side `maps.DirectionsService` with `drivingOptions` (`departureTime: new Date()`), handling `duration_in_traffic` with safe fallback to standard duration and truthful `isTrafficAware` attribution.
  - [x] Reliable straight-line Haversine fallback calculation (~30 km/h city speed heuristic) when Maps SDK or offline.
  - [x] Authenticated server-side routing fallback available at `GET /api/mechanics/route-eta` via Google Directions API.
  - [x] Resilient dual-engine map rendering: Google Maps JavaScript SDK live instance with seamless SVG vector radar canvas fallback.
- [x] Build `Screen 16: Live Citywide Dispatches Map & Tabular Matrix` (`client/src/pages/admin/AdminDispatchesPage.jsx` & `client/src/components/admin/CitywideDispatchesMap.jsx`):
  - [x] 50/50 split interface on desktop (>= 1024px): Left half features interactive citywide radar with pulsing SOS breakdown pins, mechanic fleet avatars, and live route polylines; right half features real-time dispatch operational queue with search & filters.
  - [x] Mobile-first segmented controller on mobile screens (< 1024px): `[ 🗺️ Map Radar ]` | `[ 📋 Dispatch Queue ]` for seamless single-view focus on small viewports without vertical cramming.
  - [x] Filter dispatches by status (`all`, `active`, `pending`, `en_route`, `arrived`, `in_progress`, `completed`, `cancelled`).
  - [x] Emergency reassign and manual override workflow (`ReassignDispatchModal.jsx`):
    - [x] Admin operator modal to select target verified mechanic, enter audit reason, and execute override.
    - [x] Backend endpoint `PATCH /api/admin/requests/:id/reassign` with role verification, target mechanic verification checks, state transition (`en_route`/`arrived` -> `accepted`), and permanent MongoDB `adminNotes` audit trail.
    - [x] Socket.IO real-time event broadcasting (`request_reassigned`, `dispatch_alert`, `dispatch_reassigned_away`, `request_status_updated`).
- [x] **Unified Enterprise Hybrid Admin Operations HQ Redesign (`AdminLayout.jsx` & `AdminOverviewPage.jsx`)**:
  - [x] Enterprise responsive layout shell with collapsible dark sidebar (`#0F172A`), pulse status beacon, quick telemetry counters, and mobile drawer.
  - [x] Global navbar suppression on `/admin/*` routes to eliminate redundant consumer double-headers and grant maximum viewport height to mission control.
  - [x] Persistent navigation highways: `Live Dispatches` (Screen 16 Cockpit), `Executive Overview` (KPIs & 5D Quality Index), `Mechanics Fleet`, `KYC Moderation`, `Incident Audit`, and `Revenue & GST`.
  - [x] Contextual right-hand slide-over `IncidentDossierDrawer.jsx` replacing old centered modal; displays full breakdown telemetry, live Google routing ETA, itemized financial settlement, `[Emergency Reassign]`, and `[Download Tax Invoice (PDF)]`.
  - [x] Backward-compatible URL query routing (`/admin?tab=command`, `tab=overview`, `tab=fleet`, `tab=kyc`, `tab=requests`, `tab=revenue`, and `/admin/dispatches`).
- [x] **Verification & Suite Compliance**:
  - [x] Day 36 Admin Suite (`test_admin_suite.js`): 5/5 assertions passed (Route registration, Schema audit notes, Rejection invariants, Mechanic suspension guard, Successful reassignment & Socket emissions).
  - [x] RF-FIN-01 financial test suite (`test_financial_suite.js`): 7/7 assertions passed.
  - [x] Option B integration test suite (`test_option_b_workflow.js`): 4/4 assertions passed.
  - [x] ETA Precision & Edge-Case Hardening (`locationService.js`, `CitywideDispatchesMap.jsx`, `IncidentDossierDrawer.jsx`): Real-time `duration_in_traffic` handling, synchronous `setEtaInfo(null)` state reset on unassigned tickets, asynchronous lifecycle guard (`isCurrent`), and uniform `On-Site / Direct` co-located pin (< 10m) badge attribution.
  - [x] Frontend production build (`npm run build`): 0 errors, 2,203 modules compiled in 389ms. Code-split architecture: initial entry chunk 95.97 kB (gzip: 22.89 kB), largest vendor chunk 419.97 kB (`vendor-pdf`), total 30 chunks (1,647.18 kB combined).
  - [x] Frontend lint verification (`npm run lint`): Oxlint 1.75.0 passed with 0 errors and 166 non-blocking warnings across 49 files in 24ms.
  - [x] Runtime Verification Scope: Live Google Directions traffic telemetry verified via real route queries. Full automated end-to-end browser pointer-drag interaction across live multi-incident sessions logged as NOT VERIFIED.
- [x] Commit and push

---

### Day 37 — Tuesday, 30 September 2026
**Focus: Real-Time Edge Cases, Concurrency & State Resilience**
- [x] Handle mechanic and customer network disconnects during active job (graceful "Reconnecting..." indicator with 60-second recovery window and authoritative state reconciliation on reconnect)
- [x] Handle customer page refreshes (restore active job state and PIN from localStorage and server query)
- [x] Multi-user concurrency testing & resilience architecture (3-phase attempt-guarded reservation mutex, dual compensation, sweeper recovery, idempotent completion accounting, and 8 automated concurrency tests)
- [x] Commit and push

---

## SPRINT 5 — PWA, Offline Mode & Push Notifications (Week 8–9: 2–16 Oct)

### Day 38 — Wednesday, 1 October 2026 *(Guide Review Day)*
**Focus: PWA Setup**
- [x] Install vite-plugin-pwa (^2.0.0) and sharp (^0.35.5) in client
- [x] Configure vite.config.js for PWA (generateSW strategy, workbox precache with 4MB limit, auto-update, devOptions enabled)
- [x] Create PWA manifest (name: "RapidFix - On-Demand Roadside Assistance & Emergency Fleet", short_name: "RapidFix", theme_color: "#0F172A", background_color: "#0F172A", display: "standalone", orientation: "portrait")
- [x] Generate required PWA icons (192x192, 512x512, maskable 192x192, maskable 512x512, apple-touch-icon 180x180, and favicon.ico)
- [x] Verify PWA install prompt and asset resolution on Chrome
- [x] Commit and push

---

### Day 39 — Thursday, 2 October 2026
**Focus: Service Worker & App Shell Caching**
- [x] Configure service worker to cache HTML, CSS, JS (app shell)
- [x] Verify app loads from cache when offline (DevTools → Network → Offline)
- [x] Add offline detection banner ("You are offline — showing cached data")
- [x] Commit and push

---

### Day 40 — Friday, 3 October 2026
**Focus: IndexedDB Offline Caching (idb)**
- [x] Create client/src/services/offline.js
- [x] Store nearby mechanic list in IndexedDB after each fetch
- [x] Load from IndexedDB when offline (fallback from API call)
- [x] Test: go offline → refresh → mechanic list still shows
- [x] Commit and push

---

### Day 41 — Monday, 6 October 2026
**Focus: Emergency SOS Feature & Personal Emergency Contacts (Phases 1–3 Complete)**
- [x] SOS button on User Dashboard (always visible, works offline)
- [x] On tap: open native SMS with pre-filled message (GPS coordinates + emergency text)
- [x] Show emergency contact cards (Police: 100, Ambulance: 108, Highway: 1033, RapidFix 24/7 Control: 180072743349)
- [x] One-tap call buttons for each emergency number
- [x] Personal Emergency Contacts (Sprint 5 Extension):
  - [x] Phase 1 (Backend): MongoDB User schema extension, atomic updates, concurrency safeguards, max 2-contact ceiling, 10-digit Indian phone normalization, auto-primary designation, survivor auto-promotion, multi-tenant isolation.
  - [x] Phase 2 (Frontend API & Offline Cache): authAPI & userAPI client methods, IndexedDB v3 upgrade (personal_emergency_contacts store keyed by userId), secure logout/role-switch purge, strict statutory helpline separation.
  - [x] Phase 3 (Customer UI): EmergencyContactsModal (slot ribbon 0/2 to 2/2, inline CRUD, +91 normalization, duplicate rejection), Customer Account Drawer integration (BottomNav), EmergencyOnboardingModal (non-blocking post-login prompt, database & session skip persistence), and dual-section EmergencySosModal (Trusted Personal Contacts primary-first cards with individual SOS SMS/Call, separated from Statutory Public Helplines).
  - [x] Verification: 24/24 UI & end-to-end integration tests, 13/13 Phase 1 backend tests, 5/5 Phase 2 offline tests, 0 lint errors, clean Vite PWA production build.
  - [ ] Physical-device verification on hardware Android and iOS devices (native SMS composer intent launch and cellular dialer)
- [x] Commit and push

---

### Day 42 — Tuesday, 7 October 2026
**Focus: Firebase Cloud Messaging (Backend)**
- [x] Create server/services/notificationService.js
- [x] Implement sendPushNotification(fcmToken, title, body) using Firebase Admin SDK
- [x] Store mechanic FCM token in MongoDB when mechanic registers/logs in
- [x] Trigger push notification when job is assigned to mechanic
- [x] Commit and push

---

### Day 43 — Wednesday, 8 October 2026 *(Guide Review Day)*
**Focus: Firebase Cloud Messaging (Frontend)**
- [x] Request notification permission from mechanic on login
- [x] Get FCM token from Firebase SDK
- [x] Send FCM token to backend (PATCH /api/mechanics/fcm-token)
- [x] Handle incoming push notification when app is in background
- [x] Test: job assigned → mechanic receives push notification on device
- [x] Commit and push

---

### Day 44 — Thursday, 9 October 2026
**Focus: PWA & Notification Polish**
- [x] Notification click → open app to job acceptance screen
- [x] Test full flow: Request raised → Push/Socket sent to mechanic → Mechanic accepts → Tracking begins → Dynamic PIN Handshake verified → Repair completed
- [x] Fix any notification timing or delivery issues
- [x] Commit and push

---

### Day 45 — Friday, 10 October 2026
**Focus: Offline Mode Review**
- [x] Test all offline scenarios:
  - [x] App load offline (service worker cache)
  - [x] Mechanic list offline (IndexedDB cache)
  - [x] SOS offline (sms: URI — no internet needed)
- [x] Run Lighthouse PWA audit (target score > 90)
- [x] Fix any PWA audit failures
- [x] Commit and push

---

## SPRINT 6 — Testing, Deployment & Final Documentation (Week 10–11: 13–31 Oct)

### Day 46 — Monday, 13 October 2026
**Focus: Unit Testing Setup**
- [x] Install Jest and testing libraries in both client/ and server/
- [x] Write tests for trustScoreService.js (score calculation logic)
- [x] Write tests for authMiddleware.js (valid token, expired token, missing token)
- [x] Run tests: npm test
- [ ] Commit and push

---

### Day 47 — Tuesday, 14 October 2026
**Focus: API Integration Testing**
- [x] Complete Postman collection for all endpoints (67 requests across 14 folders covering all 56 standard registered Express route handlers, 4 aliases, dev-token generator, and 8 negative/security tests)
- [x] Export and save Postman collection to project root (RapidFix_API_Collection.postman_collection.json & RapidFix_Environment.postman_environment.json)
- [x] Test all error cases via Supertest integration suite (missing fields, wrong credentials, unauthorized access, arrival OTP verification)
- [ ] Commit and push

---

### Day 48 — Wednesday, 15 October 2026 *(Guide Review Day)*
**Focus: End-to-End Flow Testing**
- [x] Test complete user journey: Register → Login → Request Help → Track Mechanic → Rate (Phase 3 Verified)
- [x] Test complete mechanic journey: Register → Approved → Receive Job → Complete (Phase 4 Verified)
- [x] Test admin journey: Login → Approve/Reject Mechanic → View Analytics → Dispatches Queue (Phase 5 Verified)
- [x] Test responsive viewports (320px to 1280px) & PWA offline cache lifecycle (Phase 6 Verified)
- [x] Document all test results (Phase 2-6 Verified & Documented)
- [x] Commit and push (Committed and pushed at `f31744d`)

---

### Day 49 — Thursday, 16 October 2026
**Focus: Cross-Browser & Mobile Testing**
- [x] Test on Chrome, Firefox, Edge (desktop) (Verified across all engines via Playwright)
- [x] Test on Chrome Android (mobile browser) (Verified via Mobile Chromium Pixel 5 emulation)
- [x] Test on Safari iOS (limited PWA support — document limitations) (Verified via WebKit Desktop & Mobile Safari emulation)
- [x] Fix any browser-specific issues (Cleaned 3,900-line malformed `logo.svg`, eliminated CLS on Services & Radar pages, isolated `pdf-lib`, added 20 CORS security tests)
- [x] Commit and push (Committed and pushed at `c2ea440`)

---

### Day 50 — Friday, 17 October 2026
**Focus: Performance Optimization**
- [x] Run Lighthouse audit (Performance, Accessibility, SEO, PWA) (Controlled 5-run matrix on Mobile Slow 4G + 4x CPU slowdown; achieved stable 98 across all runs)
- [x] Implement code splitting (React.lazy + Suspense) for large pages (`App.jsx` lazy routes + Vite manual vendor chunks; `vendor-pdf`, `vendor-react`, `vendor-firebase`, `vendor-socket`, `vendor-icons`; precache reduced to 1.4 MB)
- [x] Compress images and optimize assets (Optimized 5 PWA icons and 2 installation preview screenshots using Sharp; payload reduced by 77.7% [-1,348 KB]; cleaned unused `react.svg`)
- [x] Target Lighthouse Performance score > 80 (Achieved 98/100 score on Customer Landing [`/`] and Admin Login [`/admin/login`]; LCP reduced to 1,850 ms [-43.0%]; eliminated 8 unnecessary requests [-181.3 KB] via safe Firebase Authentication lazy initialization)
- [x] Commit and push (Committed and pushed across Phase 2: `855cd7b`, Phase 3: `ad9e07b`, Phase 4: `053bd0c`)

---

### Day 51 — Monday, 20 October 2026 (Executed: 3 November 2026)
**Focus: Security Review & Hardening**
- [x] Review all API endpoints for missing auth middleware (Verified; IDOR remediation and admin search authorization implemented)
- [x] Test for common vulnerabilities (XSS, injection via Mongoose validators) (Verified via 1,245-line automated test suite `server/tests/securityHardening.test.js`)
- [x] Confirm helmet.js headers are applied (Content Security Policy, frameguard, HSTS, noSniff verified)
- [x] Confirm rate limiting is active on auth routes (Strict login-only rate limiting active on POST /api/auth/admin-login, POST /api/auth/verify-token, and POST /api/auth/verify-otp to prevent credential stuffing; all non-login endpoints remain unthrottled)
- [x] Commit and push (Committed and pushed to origin/main at `848fd73`)

---

### Day 52 — Tuesday, 21 October 2026 (Executed: 14–15 November 2026)
**Focus: Docker Setup, Firebase Storage Setup & Production Repository Preparation**
- [x] **Firebase Storage Setup (upgrade Firebase project to Blaze plan)**
  - [x] Upgrade Firebase project to Blaze (pay-as-you-go) plan — project `rapidfix-efafd` active
  - [x] Enable Firebase Storage in `asia-south1` region (`rapidfix-efafd.firebasestorage.app` with `kyc/` and `requests/` cloud folders)
  - [x] Update storage security rules (authenticated users only, role-based path validation)
  - [x] Update server storage infrastructure to upload to Firebase Storage with stream-based processing and authenticated Express proxy retrieval (`server/services/storageService.js` & `server/middleware/secureUploadMiddleware.js`)
  - [x] Test document upload → verified file appears in Firebase Storage bucket & console
  - [x] Execute Stage D legacy data migration (13 physical files migrated to Cloud Storage, 31 MongoDB references updated across collections, zero data loss)
- [x] **Stage E Production Repository Cleanup & GitHub Publication**
  - [x] Complete security containment, test artifact cleanup, and documentation consolidation
  - [x] Stage and verify approved 41 production files (commit `b18f36f`)
  - [x] Push approved commit `b18f36f` to `origin/main` on GitHub
  - [x] Complete controlled local workspace cleanup and credential integrity verification
- [x] **Docker Setup & Container Hardening**
  - [x] Create multi-stage Alpine `server/Dockerfile` (Node 20, non-root `node` user, built-in `/api/health` probe)
  - [x] Create hardened `.dockerignore` and `server/.dockerignore` (excluding secrets, uploads, backups, logs, and tests)
  - [x] Make Firebase Admin initialization compatible with both local `serviceAccountKey.json` and Google Cloud Run ADC (`server/config/firebase-admin.js`)
  - [x] Full automated regression pass: 229/229 backend tests passing across 9 suites in 6.92s (exit code 0), frontend build passing in 425ms, oxlint clean in 26ms
  - [x] Build Docker image via Google Cloud Build (resolved local Docker daemon absence; container built and pushed to Artifact Registry in Day 53 Stage B3/C1.3)
  - [x] Run Docker container and test health check (verified via Cloud Run container startup and live /api/health and /api/ready probes in Day 53 Stage C2)


---

### Day 53 — Wednesday, 22 October 2026 *(Guide Review Day)*
**Focus: Google Cloud Run Deployment (Backend)**
- [x] Install and configure Google Cloud CLI (gcloud) (GCP project `rapidfix-efafd`, number `217654167597`, region `asia-south1`)
- [x] Authenticate with Google Cloud account & configure Secret Manager (Rotated JWT secret via `crypto.randomBytes(64)`; created secrets `rapidfix-mongodb-uri` and `rapidfix-jwt-secret`; granted `roles/secretmanager.secretAccessor` to `rapidfix-backend-sa@rapidfix-efafd.iam.gserviceaccount.com`)
- [x] Resolve Cloud Build IAM permissions and push Docker image to Google Artifact Registry (Remediated staging bucket 403; built and pushed `asia-south1-docker.pkg.dev/rapidfix-efafd/rapidfix-repo/rapidfix-backend:day53-c1.2` `@sha256:550ab7c282756158482bce841f830f4841844f86166a26ee0b234c74898634cb`)
- [x] Implement database-aware startup and liveness health checks (Implemented `GET /api/ready` checking Mongoose connection state; decoupled `GET /api/health` process liveness; refactored `server/server.js` with async `startServer()`; authored 14/14 passing tests in `server/tests/healthCheck.test.js`)
- [x] Deploy to Google Cloud Run (Service `rapidfix-backend`, revision `rapidfix-backend-00001-t45`, runtime SA `rapidfix-backend-sa`, concurrency 80, max instances 1, timeout 3600s, session affinity enabled, Secret Manager mounts for `MONGODB_URI` and `JWT_SECRET`)
- [x] Verify backend health check and live smoke test battery at Cloud Run URL (`https://rapidfix-backend-3i2wjiepaq-el.a.run.app` — 7/7 smoke tests passed: liveness, readiness, CORS for Firebase domains, unauthorized origin rejection, protected route 401, Socket.IO polling handshake)
- [x] Commit and push

---

### Day 54 — Thursday, 23 October 2026 (Completed 16 November 2026)
**Focus: Firebase Hosting Deployment, Authenticated Image Access Hardening & Cloud Run Revision 2**
- [x] Hardened authenticated image display architecture across `BookMechanicPage`, `ConfirmPage`, `TrackingPage`, `RadarPage`, and `SecureImage` component
- [x] Implemented staged upload zero-trust authorization in backend middleware (`server/middleware/secureUploadMiddleware.js` Case D)
- [x] Authored and executed unmocked real Google Cloud Storage lifecycle integration test runner (`server/tests/runRealImageStorageTest.js`) against bucket `rapidfix-efafd.firebasestorage.app` (7/7 steps passed)
- [x] Isolated Admin Journey Playwright teardown assertions (`client/e2e/adminJourney.spec.js`) to clean only test-created records
- [x] Staged 13 approved files and committed atomic release `92cddb7f804cbb9b52d6d87221154282ccbc512f` (`fix: resolve authenticated image previews and upload access`)
- [x] Pushed approved commit `92cddb7` to `origin/main` cleanly
- [x] Built production backend container with Google Cloud Build (Build ID `1dc0cc78-1a5f-44c5-8368-416c217c52b2`, digest `sha256:3f4ff9ecf9692a21ff94c34cb5ed4df870e8bb351e04a84bbc0e6dbf99f4730a`)
- [x] Deployed updated backend to Cloud Run revision `rapidfix-backend-00002-rls` (100% traffic, startup & liveness probes passing, live CORS enabled)
- [x] Built optimized React production bundle (`npm --prefix client run build`: 59 assets, 52 PWA precached files)
- [x] Deployed frontend to Firebase Hosting (`npx firebase-tools deploy --only hosting --project rapidfix-efafd`, Release `2026-11-16 18:54:13 IST`)
- [x] Verified live production frontend at `https://rapidfix-efafd.web.app` and `https://rapidfix-efafd.firebaseapp.com`
- [x] Executed Playwright production verification suite `client/e2e/productionVerification.spec.js` (37 / 37 passed across 9 viewports with zero horizontal overflow)
- [x] Executed Playwright image display suite `client/e2e/imageDisplayVerification.spec.js` (6 / 6 passed)
- [x] Conducted Phase 3.3 production integration verification audit (zero mutations to production Atlas, zero cellular SMS quota consumption)
- [x] Conducted Phase 3.3.1 forensic evidence reconciliation (reconciled Gap A test exits/timeouts, Gap B 70-byte PNG fixture vs 68-byte code comment typo, and Gap C local Express vs Cloud Run boundaries)

---

### Day 55 — Friday, 24 October 2026
**Focus: Production Environment Testing & Master Readiness Audit**
- [x] Test complete app flow using deployed URLs (not localhost)
  - [x] Executed Playwright production E2E suite (`productionVerification.spec.js`) against `https://rapidfix-efafd.web.app`: 37 / 37 passed across 9 responsive viewports (320px–1440px with zero horizontal scroll)
  - [x] Executed Playwright image display suite (`imageDisplayVerification.spec.js`): 6 / 6 passed (blob preview, ConfirmPage thumbnail, SecureImage streaming)
  - [x] Verified PWA assets on production CDN (manifest, sw.js, registerSW.js, 4 application icons)
- [x] Verify MongoDB Atlas connects from Cloud Run (whitelist Cloud Run NAT IP if needed)
  - [x] Validated Cloud Run revision `rapidfix-backend-00002-rls` live logs confirming MongoDB Atlas connection
  - [x] Verified `/api/ready` readiness probe returning HTTP 200 with `status: "READY", database: "connected"`
- [x] Verify Firebase Auth works on deployed frontend
  - [x] Verified route guards redirect unauthenticated users cleanly across Customer, Mechanic, and Admin boundaries
  - [x] Preserved cellular SMS quota by avoiding automated production SMS transmissions
- [x] Verify Socket.IO works between deployed frontend and Cloud Run backend
  - [x] Probed live Cloud Run Engine.IO polling handshake returning HTTP 200 with session ID and `upgrades: ["websocket"]`
  - [x] Executed isolated Socket.IO room access control suite (`test_socket_isolated.js`): 4 / 4 passed
- [x] Fix any production-specific issues & security audit
  - [x] Executed full backend regression suite (10 test suites, 250 / 250 passed, 0 failed, 0 skipped)
  - [x] Executed Cloud Run Storage Proxy fail-closed security probes (4 / 4 passed)
  - [x] Identified Google Maps Platform API key restriction vulnerability and documented comprehensive HTTP referrer & API restriction remediation procedure (STATUS: REMEDIATION REQUIRED — NOT YET PERFORMED in Google Cloud Console)
  - [x] Authored Phase 11 manual browser verification matrices across 5 distinct areas (Customer Journey, Mechanic Journey, Admin Journey, Responsive & Multi-Browser Verification, PWA Lifecycle & Boundary Resilience) with strict safety boundaries (visual inspection only vs mutating actions not authorized on production)
  - [x] Authored Phase 12 master documentation `DAY55_FINAL_MASTER_REPORT.md` (12 comprehensive sections, 303 discrete checks reconciled)
- [x] Day 55 audit completed under strict zero-source-code-modification and zero-production-mutation governance

---

### Day 56 — Tuesday, 27 October 2026 (Planned) / Completed: Tuesday, 17 November 2026
**Focus: Full-Stack Architecture Audit & Final Master Documentation**
*(Timeline Status Note: Day 56 documentation and full-stack architecture audit was completed on 17 November 2026. Days 57–61 remain pending with 56/61 total tasks complete [91.8%]. The October/November baseline schedule dates listed below represent original planned milestones that have elapsed; new calendar dates for the pending viva preparation and final submission have not yet been formally assigned).*
- [x] Complete PROJECT_REPORT.md with all implemented features
  - [x] Verified and preserved 25-chapter canonical structure with zero numbering shifts (17 chapters modified against baseline; 8 chapters verified identical to baseline)
  - [x] Updated Chapter 1: Abstract (updated tech stack summary and notification architecture)
  - [x] Updated Chapter 5: Objectives (updated Objective 5 notification channels & scope removal of MSG91 due to paid costs)
  - [x] Updated Chapter 6: Proposed System Overview (updated mechanic discovery notifications via FCM & Socket.IO)
  - [x] Updated Chapter 7: System Architecture (React 19 UI, Tailwind CSS v4, Workbox 52 precache assets, single Firebase Services box avoiding FCM duplication, clean MongoDB Atlas index definitions, Section 7.3 sequence diagram with untruncated event names [join_request_room, mechanic_location_update, customer_location_stream], Section 7.4 real-time Socket.IO event architecture)
  - [x] Updated Chapter 8: Technology Stack and Justification (React 19, Router 7, Vite 8, Express 5, Mongoose 9, Node.js 20 Alpine container runtime [`node:20-alpine` — EOL on 30 April 2026, container upgrade to Node.js 22 LTS pending] / Node.js 22 LTS local dev; MSG91 removed from current stack)
  - [x] Updated Chapter 9: Database Design (5 primary collections, Section 9.4 `media`/`photos`/`vehicleSnapshot`, Section 9.6 `EmergencyContacts Collection (Statutory Helplines)` & embedded personal contact schema, Section 9.7 Geospatial Indexing)
  - [x] Updated Chapter 10: API Design (reconciled 52 controller exports, 60 route registrations across 5 modules [56 unique method+path pairs], direct probes & reverse proxy; confirmed all 15 request routes in server/routes/requestRoutes.js including verified dual registrations POST /api/requests/:id/confirm-payment and PATCH /api/requests/:id/rate; Section 10.6 Socket.IO event catalog; Section 10.7 Statutory Helplines `GET /api/emergency/contacts` & Personal Emergency Contacts CRUD `/api/auth/emergency-contacts/*`; Section 10.8 System Probes `/api/health`, `/api/ready` & Case D `/uploads/*`)
  - [x] Updated Chapter 11: Module-wise Description (Discovery and Notification modules updated to FCM & Socket.IO)
  - [x] Updated Chapter 12: Real-Time Communication Design (reconciled rooms request_<requestId>, mechanic_<mechanicId>, user_<userId>; telemetry events mechanic_location_update, customer_location_stream, job_assigned; client-driven reconnection handling)
  - [x] Updated Chapter 15: Security Architecture (production CORS origins, scoped auth rate limiter `authLimiter` 30 req / 15 min, Case D Authenticated Reverse Proxy media security)
  - [x] Updated Chapter 17: Implementation Plan (Day 1 setup aligned with Atlas cluster init; obsolete MSG91 setup reference removed)
  - [x] Updated Chapter 18: Testing Strategy & QA Verification (reconciled authoritative 305 total verification checkpoints [303 Day 55 automated tests/probes passed + 2 Day 56 build/quality checks verified] alongside expanded 312 infrastructure view [including 7 standalone PWA CDN probes]; distinguished Day 56 focused rerun of 3 suites with 53 tests passed as an overlapping subset not double-counted; no overall 100% pass rate claimed)
  - [x] Updated Chapter 19: Deployment Architecture (Cloud Run revision `rapidfix-backend-00002-rls`, Node.js 20 Alpine multi-stage container snippet [Node.js 20 EOL on 30 April 2026, container upgrade to Node.js 22 LTS pending], Min 0, Max 1 instance constraint, reproducible deployment command pinned to immutable digest sha256:3f4ff9ec... in regional repository rapidfix-repo with :latest mutable placeholder qualified; Firebase Hosting live production release with 59 generated output files [52 Workbox precache entries])
  - [x] Updated Chapter 21: Constraints and Limitations (explicit status: Google Maps API key restriction `STATUS: REMEDIATION REQUIRED — NOT YET PERFORMED`, third-party SMS cost scope removal, physical device testing boundaries)
  - [x] Updated Chapter 23: Complete File Structure (fully aligned with verified role-based client pages, component hierarchy, and Express 5 backend layout)
  - [x] Updated Chapter 24: Success Criteria & Verification Status (formal 23-criteria evaluation summary table: 11 Verified, 10 Partially Verified, 1 Not Verified, 1 Not Implemented / Scope Removed)
  - [x] Updated Chapter 25: References (sequential renumbering 1–18; obsolete MSG91 link removed)
- [x] Update SESSION_NOTES.md with complete history
  - [x] Appended Day 56 comprehensive engineering ledger documenting full-stack audit, deliverables, and architecture alignment
  - [x] Forensically repaired 10 character corruption sequences in Day 48 records (restoring `verificationStatus`, `rejectionReason`, `aria-live`, `tel:`, filenames, and `vite build`)
  - [x] Verified design tokens against `client/src/index.css` (`--primary: #0F172A`, `--canvas: #F8FAFC`, `--border: #E2E8F0`, `--success: #16A34A`, `--sos: #DC2626`)
  - [x] Preserved exact CRLF line endings across all 6,577 lines with zero standalone CR/LF, vertical tabs, bells, or form feeds
- [x] Technical diary ledger in SESSION_NOTES.md updated (Days 1–56 historical engineering log verified and reconciled within this repository; separate external companion diary repository [github.com/SVM3116/rapidfix-diary] has not been independently verified and is tracked separately)
- [x] Final review of .env.example (ensure all new variables documented)
  - [x] Audited and documented 5 confirmed backend variables: `ALLOWED_ORIGINS`, `GOOGLE_MAPS_API_KEY`, `FIREBASE_STORAGE_BUCKET`, `ENABLE_DEV_TOKEN`, `TEST_MONGODB_URI`
  - [x] Used safe generic placeholders with zero secret or credential exposure; confirmed byte-level file preservation (SHA256: `c87bf4390e11dfd4320d849c92a449560089cb71eaa006f6195c77a18d4a9f13`, 2,096 bytes; strictly protected from modification during reconciliation; documented pre-follow-up snapshot limitations)
- [x] Day 56 documentation completed under strict zero-source-code-modification and zero-production-mutation governance (staging and commit pending separate user authorization)

---

### Day 57 — Wednesday, 28 October 2026 (Planned) / Completed: Friday, 20 November 2026
**Focus: Code Freeze, Routes API v2 Review, Dispatch Audio Review & Production Lighthouse Audit**
- [x] Code freeze — no new features after this point; codebase locked for final academic evaluation
- [x] Final git log review (all commits clean and descriptive: d7818ae, d8f2b8e, 87f9dce, e3a539a, 11e0406, adaac5a, a79fcf1)
- [x] Ensure GitHub repository is up to date (synced at origin/main commit d7818ae)
- [x] Routes API v2 review (computeRoutes implementation verified across TrackingPage, NavigationPage, DashboardPage, locationService.js, mechanicController.js)
- [x] Dispatch alert audio review (alerttone.mp3 asset, start triggers, and stop conditions verified in DispatchAlertModal.jsx and DashboardPage.jsx)
- [x] Full regression test execution (Backend Jest: 12 suites, 270 / 270 passed in 142.2s; Vite production build: 612ms, 0 errors)
- [x] Production Lighthouse audit on deployed URL (https://rapidfix-efafd.web.app):
  - [x] Mobile Audit: Performance 98, Accessibility 100, Best Practices 100, SEO 100 (FCP 1.8s, LCP 1.8s, TBT 40ms, CLS 0)
  - [x] Desktop Audit: Performance 99, Accessibility 93, Best Practices 100, SEO 100 (FCP 0.5s, LCP 0.8s, TBT 0ms, CLS 0)
  - [x] Official HTML & JSON audit artifacts saved in test-results/
- [-] Commit and push — deferred per user instructions (zero uncommitted mutations / staging governance)

---

### Day 58 — Thursday, 29 October 2026 (Planned — Historical Schedule Date Elapsed; Work Remains Pending) *(Final Guide Review)*
**Focus: Project Presentation Preparation**
- [ ] Prepare demo script for viva (step-by-step user + mechanic + admin flow)
- [ ] Prepare architecture diagram for presentation
- [ ] List all technologies used with justification
- [ ] Rehearse live demo on deployed URLs

---

### Day 59–61 — Friday, 30 October to Sunday, 1 November 2026 (Planned — Historical Schedule Date Elapsed; Work Remains Pending)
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
| Sprint 3 — React UI | Days 16–27 | 12/12 Complete ✅ *(All tasks completed)* |
| Sprint 4 — Maps & Tracking | Days 28–37 | 10/10 Complete ✅ (Days 28–37) |
| Sprint 5 — PWA & Notifications | Days 38–45 | 8/8 Complete ✅ (Days 38–45) |
| Sprint 6 — Testing & Deployment | Days 46–61 | 12/16 Complete ✅ *(Days 46–57 Complete; Days 58–61 Pending)* |
| **Total** | **61 working days** | **57/61 Complete (93.4%)** *(4 Pending)* |

---

*Last updated: 20 November 2026 — Sprint 6 / Day 57: Code Freeze, Routes API v2 Review, Dispatch Audio Review, Production Lighthouse Audit (Mobile 98/100/100/100, Desktop 99/93/100/100) & Backend Jest Regression (270/270 passed)*
*Next session: Sprint 6 / Day 58 (Pending) — Viva Presentation Preparation, Slides & Live Demonstration Script*



