# RapidFix — Project Report
## Trust-Based Real-Time Roadside Assistance Platform

> **Major Project Phase-II (BCB685)**
> Department of Computer Science and Engineering
> Visvesvaraya Technological University, Belagavi
> Academic Year: 2025–26 | 7th Semester

---

## Team Details

| Name | USN | Role |
|------|-----|------|
| Arihant V. Hachchambali | 2VX23CB008 | Backend & Database |
| Bheemanagouda Biradar | 2VX23CB013 | UI/UX & Frontend |
| Manoj Kumar V. | 2VX23CB028 | Full-Stack Developer (Primary Coder) |
| Rohan Sanjay Sanadi | 2VX23CB040 | Testing & Documentation |

**Project Guide:** Prof. P.V. Gajanan
**Implementation Period:** 11 August 2026 – 31 October 2026 (81 working days)

---

## 1. Abstract

RapidFix is a trust-based, real-time roadside assistance platform designed for Indian roads. The platform connects vehicle breakdown victims with verified, nearby mechanics through a live tracking interface, transparent trust scoring, and instant notification system. The system operates as a Progressive Web App (PWA), ensuring core functionality is available offline — a critical requirement for users in low-connectivity rural and highway environments. RapidFix addresses the complete breakdown-to-resolution workflow: from distress detection through real-time mechanic dispatch, live GPS tracking, service completion, to post-service trust score update.

---

## 2. Problem Statement

Vehicle breakdowns on Indian roads — especially on highways, rural stretches, and during odd hours — leave motorists stranded with no reliable way to find professional mechanical help. Existing solutions suffer from one or more of the following critical shortcomings:

- **No real-time mechanic tracking:** Users are given a phone number but have no visibility into whether the mechanic is actually coming, how far away they are, or how long they will take.
- **No trust or verification system:** Anyone can list themselves as a mechanic, with no background check, no credential verification, and no accountability after a bad service.
- **No offline capability:** Most platforms require a stable internet connection, which fails precisely when users need help most — on highways and rural roads with poor coverage.
- **No structured job dispatch:** Mechanics have no centralized system to receive, accept, or manage incoming job requests professionally.
- **No emergency fallback:** Platforms do not provide emergency contact options or SOS functionality when no mechanic is available.

RapidFix solves all five of these problems in a single unified platform.

---

## 3. Objectives

1. Build a **real-time mechanic tracking system** using GPS and WebSocket communication.
2. Implement a **trust score system** that rates mechanics based on verified service history, response time, and user feedback.
3. Develop a **mechanic verification workflow** with Aadhaar and driving licence document upload and admin review.
4. Create an **offline-first Progressive Web App** that caches mechanic data in the browser for use without internet.
5. Build a **live job assignment system** that notifies nearby mechanics via SMS (MSG91) and push notifications (Firebase Cloud Messaging) when a service request is raised.
6. Integrate **Google Maps** for real-time location display, mechanic proximity search, and route visualization.
7. Implement **Firebase Phone OTP authentication** for secure, password-free login — suitable for users across all literacy levels in India.
8. Build an **Admin Dashboard** for mechanic verification, platform analytics, and trust score management.
9. Deploy the complete application on **Google Cloud Platform** (Cloud Run for backend, Firebase Hosting for frontend).
10. Ensure the application meets all **VTU Major Project Phase-II** requirements for documentation, architecture, and functionality.

---

## 4. Existing System and Literature Gap

### 4.1 Existing Solutions

| Platform | Limitations |
|----------|-------------|
| JustDial / Sulekha | Lists mechanics but no real-time tracking, no trust score, no job dispatch |
| Indian Motor Insurance apps | Only for accident-related towing, not general mechanical help |
| Local mechanic contact networks | Informal, unverified, no accountability, no tracking |
| Uber-like apps (no equivalent in this domain) | No platform exists in India that provides Uber-style mechanic dispatch with tracking |

### 4.2 Literature Gap

Reviewed research papers and existing systems reveal the following gaps that RapidFix directly addresses:

- **Gap 1:** No existing Indian platform combines real-time GPS tracking with mechanic dispatch for roadside assistance.
- **Gap 2:** Trust and reputation systems for service workers in the unorganized sector (mechanics, plumbers, electricians) are absent in the Indian market.
- **Gap 3:** Offline-first architecture for emergency service apps has not been explored for Indian roadside assistance use cases.
- **Gap 4:** Integration of government ID verification (Aadhaar) with a trust scoring mechanism has not been implemented in any roadside assistance platform.

---

## 5. Proposed System

RapidFix proposes a three-sided platform:

### 5.1 User Side (Vehicle Owner)
- Register and log in using phone number OTP
- Raise a service request by sharing current GPS location
- View a live map showing nearby verified mechanics sorted by trust score and distance
- Track the assigned mechanic's real-time movement on the map
- Communicate via in-app chat or direct call
- Rate the mechanic after service completion
- Access core features offline (cached mechanic list)

### 5.2 Mechanic Side
- Register and submit verification documents (Aadhaar, driving licence, vehicle documents)
- Wait for admin approval before becoming active on the platform
- Receive job alerts via SMS and push notification
- Accept or reject incoming job requests
- Navigate to the user's location using integrated map
- Update job status (On the way → Arrived → In Progress → Completed)
- View earning history and trust score dashboard

### 5.3 Admin Side
- Review and approve or reject mechanic verification requests
- View all active service requests and mechanic locations in real time
- Manage trust scores (override if necessary)
- View platform analytics (requests per day, mechanic response times, regional demand)
- Deactivate mechanic accounts for violations

---

## 6. System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER (PWA)                           │
│  React + Vite  |  Google Maps JS API  |  Firebase SDK  |  IndexedDB │
└────────────────────────────┬────────────────────────────────────────┘
                             │  HTTPS + WebSocket (Socket.IO)
┌────────────────────────────▼────────────────────────────────────────┐
│                      BACKEND LAYER (Cloud Run)                       │
│           Node.js + Express + Socket.IO + Mongoose                   │
│   ┌──────────┐ ┌───────────┐ ┌──────────┐ ┌──────────────────────┐ │
│   │  Auth    │ │  Service  │ │ Mechanic │ │   Real-Time Engine   │ │
│   │  Routes  │ │  Routes   │ │  Routes  │ │   (Socket.IO rooms)  │ │
│   └──────────┘ └───────────┘ └──────────┘ └──────────────────────┘ │
└────────────────────────────┬────────────────────────────────────────┘
                             │
         ┌───────────────────┴──────────────────┐
         │                                      │
┌────────▼─────────┐                  ┌─────────▼────────┐
│  MongoDB Atlas   │                  │  Firebase Services│
│  (Cloud DB)      │                  │  Auth | FCM | CDN │
│  Mumbai Region   │                  └──────────────────┘
└──────────────────┘
         │
┌────────▼─────────┐
│  MSG91 Gateway   │
│  (SMS to India)  │
└──────────────────┘
```

### 6.1 Data Flow — Service Request Lifecycle

```
User raises request
        │
        ▼
Backend finds nearby mechanics (MongoDB geospatial query, 5km radius)
        │
        ▼
Backend sends SMS to top 3 mechanics (MSG91)
        │
        ▼
Backend sends push notification (Firebase Cloud Messaging)
        │
        ▼
First mechanic to accept → job assigned
        │
        ▼
Socket.IO room created for User + Mechanic pair
        │
        ▼
Mechanic GPS location emitted every 5 seconds → User sees live on map
        │
        ▼
Mechanic marks job Complete → Socket room closed
        │
        ▼
User rates mechanic → Trust score updated in MongoDB
```

---

## 7. Technology Stack

### 7.1 Frontend (client/)

| Technology | Version | Purpose |
|-----------|---------|---------|
| React | 18.x | UI component framework |
| Vite | 8.x | Build tool and dev server |
| react-router-dom | 6.x | Client-side routing |
| axios | 1.x | HTTP requests to backend |
| socket.io-client | 4.x | Real-time WebSocket connection |
| idb | 8.x | IndexedDB for offline caching |
| firebase | 11.x | Auth, FCM, Storage |
| Google Maps JS API | — | Live map, geocoding, routing |
| CSS (Vanilla) | — | Styling |

### 7.2 Backend (server/)

| Technology | Version | Purpose |
|-----------|---------|---------|
| Node.js | 24.x | JavaScript runtime |
| Express | 4.x | HTTP server framework |
| Socket.IO | 4.x | Real-time bidirectional events |
| Mongoose | 8.x | MongoDB ODM |
| jsonwebtoken | 9.x | JWT authentication |
| bcryptjs | 2.x | Password hashing |
| cors | 2.x | Cross-origin request handling |
| dotenv | 16.x | Environment variable management |
| multer | 1.x | File upload handling |
| helmet | — | HTTP security headers |
| morgan | — | HTTP request logging |

### 7.3 Database

| Service | Purpose |
|---------|---------|
| MongoDB Atlas M0 (Free) | Primary cloud database — users, mechanics, requests, trust scores |
| IndexedDB (Browser) | Offline cache for nearby mechanic list |

### 7.4 Cloud and Third-Party Services

| Service | Purpose |
|---------|---------|
| Google Cloud Run | Backend container hosting (auto-scaling, serverless) |
| Firebase Hosting | Frontend PWA hosting (CDN, HTTPS) |
| Firebase Authentication | Phone OTP login |
| Firebase Cloud Messaging | Web Push notifications to mechanics |
| Firebase Storage | Mechanic document uploads (Aadhaar, licence) |
| MongoDB Atlas | Managed cloud database |
| MSG91 | SMS gateway for India (mechanic job alerts) |
| Google Maps JavaScript API | Live tracking map, proximity search |

---

## 8. Database Schema

### 8.1 User Collection
```json
{
  "_id": "ObjectId",
  "name": "String",
  "phone": "String (unique)",
  "firebaseUID": "String",
  "role": "user | mechanic | admin",
  "location": {
    "type": "Point",
    "coordinates": [longitude, latitude]
  },
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

### 8.2 Mechanic Collection
```json
{
  "_id": "ObjectId",
  "userId": "ObjectId (ref: User)",
  "name": "String",
  "phone": "String",
  "specialization": ["puncture", "engine", "electrical", "towing"],
  "vehicleTypes": ["2-wheeler", "4-wheeler", "truck"],
  "documents": {
    "aadhaar": "String (Storage URL)",
    "drivingLicence": "String (Storage URL)",
    "vehicleRC": "String (Storage URL)"
  },
  "verificationStatus": "pending | approved | rejected",
  "isActive": "Boolean",
  "location": {
    "type": "Point",
    "coordinates": [longitude, latitude]
  },
  "trustScore": "Number (0-5)",
  "totalJobs": "Number",
  "fcmToken": "String",
  "createdAt": "Date"
}
```

### 8.3 ServiceRequest Collection
```json
{
  "_id": "ObjectId",
  "userId": "ObjectId (ref: User)",
  "mechanicId": "ObjectId (ref: Mechanic)",
  "issueType": "puncture | engine | electrical | towing | other",
  "description": "String",
  "userLocation": {
    "type": "Point",
    "coordinates": [longitude, latitude]
  },
  "status": "pending | assigned | in-progress | completed | cancelled",
  "statusHistory": [
    { "status": "String", "timestamp": "Date" }
  ],
  "estimatedArrival": "Number (minutes)",
  "fare": "Number",
  "rating": "Number (1-5)",
  "review": "String",
  "createdAt": "Date",
  "completedAt": "Date"
}
```

### 8.4 TrustScore Collection
```json
{
  "_id": "ObjectId",
  "mechanicId": "ObjectId (ref: Mechanic)",
  "userId": "ObjectId (ref: User)",
  "requestId": "ObjectId (ref: ServiceRequest)",
  "rating": "Number (1-5)",
  "review": "String",
  "responseTime": "Number (minutes)",
  "createdAt": "Date"
}
```

---

## 9. API Endpoints

### 9.1 Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/verify-otp | Verify Firebase OTP and issue JWT |
| POST | /api/auth/refresh | Refresh JWT token |
| GET | /api/auth/me | Get current user profile |

### 9.2 Mechanics
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/mechanics/register | Register as mechanic (with document upload) |
| GET | /api/mechanics/nearby | Get verified mechanics within radius |
| GET | /api/mechanics/:id | Get mechanic profile and trust score |
| PATCH | /api/mechanics/location | Update mechanic's live GPS location |
| PATCH | /api/mechanics/status | Toggle mechanic active/inactive |

### 9.3 Service Requests
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/requests | Create new service request |
| GET | /api/requests/:id | Get request details |
| PATCH | /api/requests/:id/status | Update request status |
| POST | /api/requests/:id/rate | Submit rating after completion |
| GET | /api/requests/user/history | User's past requests |
| GET | /api/requests/mechanic/history | Mechanic's job history |

### 9.4 Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/admin/mechanics/pending | List pending verification requests |
| PATCH | /api/admin/mechanics/:id/verify | Approve or reject mechanic |
| GET | /api/admin/analytics | Platform usage analytics |
| PATCH | /api/admin/mechanics/:id/trustscore | Override trust score |

### 9.5 Socket.IO Events
| Event | Direction | Description |
|-------|-----------|-------------|
| `join-request-room` | Client → Server | Join tracking room for a request |
| `mechanic-location` | Server → Client | Mechanic GPS update (every 5s) |
| `job-assigned` | Server → Client | Notify mechanic of new job |
| `job-status-update` | Server → Client | Status change broadcast |
| `request-cancelled` | Server → Client | Job cancellation broadcast |

---

## 10. Key Features

### 10.1 Trust Score System
- Score ranges from 0.0 to 5.0 (two decimal places)
- Calculated as weighted average of:
  - User rating after service (60%)
  - Response time to accept job (20%)
  - Job completion rate (20%)
- Score is permanently recorded per service and cannot be deleted
- Displayed on mechanic profile as stars + numeric score

### 10.2 Offline Mode (PWA)
- Service Worker caches the React app shell (HTML, CSS, JS)
- When the app is opened offline, the cached UI loads instantly
- Nearby mechanic list (fetched when online) is stored in IndexedDB
- Offline banner displayed when no internet connection is detected
- Emergency SOS button uses `sms:` URI scheme (native SMS, works without internet)

### 10.3 Mechanic Verification
- Mechanic submits: full name, phone, specialization, vehicle types, Aadhaar image, Driving Licence image
- Documents are uploaded to Firebase Storage (secure, not public)
- Admin reviews documents in Admin Dashboard
- Mechanic is shown as "Unverified" until approved — unverified mechanics are not shown in search results
- Verified badge displayed on mechanic profile

### 10.4 Real-Time Tracking
- Mechanic's device sends GPS coordinates every 5 seconds using the browser's Geolocation API
- Coordinates are emitted to the Socket.IO server
- Server forwards coordinates to the user's socket room
- User sees mechanic marker moving in real time on Google Maps
- ETA is recalculated using Google Maps Distance Matrix API on each location update

### 10.5 Emergency SOS
- Available on the User Dashboard even when offline
- Tapping SOS opens the native SMS app pre-filled with current GPS coordinates and an emergency message
- Uses the `sms:` URI scheme — no internet required
- Emergency contacts (Police: 100, Ambulance: 108, Highway Helpline: 1033) displayed with one-tap call buttons

---

## 11. Implementation Plan

### Phase Overview

| Phase | Weeks | Focus |
|-------|-------|-------|
| Sprint 1 | Week 1 (11–17 Aug) | Setup, environment, backend init |
| Sprint 2 | Week 2–3 (18 Aug – 1 Sep) | Auth, DB models, core APIs |
| Sprint 3 | Week 4–5 (2–16 Sep) | React UI, routing, Google Maps |
| Sprint 4 | Week 6–7 (17 Sep – 1 Oct) | Socket.IO tracking, job system |
| Sprint 5 | Week 8–9 (2–16 Oct) | PWA, offline mode, push notifications |
| Sprint 6 | Week 10–11 (17–30 Oct) | Testing, deployment, final docs |
| Buffer | 31 Oct | Submission |

### Week-by-Week Breakdown

#### Week 1 (11–17 Aug) — Foundation
- Day 1: MongoDB Atlas + MSG91 setup ✅
- Day 2: Vite + React init, dependencies, .env, Git ✅
- Day 3: Express server, MongoDB connection
- Day 4: Backend folder structure, middleware setup
- Day 5: Firebase project setup, .env integration

#### Week 2 (18–24 Aug) — Authentication
- Firebase Auth (Phone OTP) integration
- JWT middleware for backend route protection
- User model and registration endpoint
- Mechanic registration with document upload (Multer + Firebase Storage)
- Auth testing

#### Week 3 (25–31 Aug) — Core Backend APIs
- Service Request CRUD APIs
- Mechanic nearby search (MongoDB Geospatial — `$near`)
- MSG91 SMS integration (job alert on new request)
- Admin verification endpoints
- API testing with Postman

#### Week 4 (1–7 Sep) — React UI Foundation
- React Router setup (all routes defined)
- Login page (Firebase OTP flow)
- User Dashboard layout
- Mechanic Dashboard layout
- Admin Panel layout
- Reusable components (Button, Card, Modal, LoadingSpinner)

#### Week 5 (8–14 Sep) — Google Maps Integration
- Google Maps JavaScript API integration
- User location detection (Geolocation API)
- Nearby mechanic markers on map
- Mechanic profile popup on marker click
- Distance and ETA display

#### Week 6 (15–21 Sep) — Real-Time Tracking
- Socket.IO server setup
- Mechanic GPS location emission (every 5 seconds)
- User side: real-time mechanic marker movement
- Job assignment Socket.IO events
- Status update broadcast

#### Week 7 (22–28 Sep) — Job Lifecycle
- Complete request flow: raise → assign → accept → in-progress → complete
- Mechanic job acceptance/rejection UI
- Status history display
- Rating and review submission
- Trust score calculation and update

#### Week 8 (29 Sep – 5 Oct) — PWA and Offline
- vite-plugin-pwa configuration
- Service Worker setup
- IndexedDB caching of mechanic list
- Offline detection banner
- Emergency SOS button with `sms:` URI
- PWA install prompt

#### Week 9 (6–12 Oct) — Push Notifications
- Firebase Cloud Messaging (FCM) setup
- FCM token storage per mechanic
- Push notification on job assignment
- Notification permission flow in UI
- FCM + Socket.IO coordination

#### Week 10 (13–19 Oct) — Testing
- Unit testing (Jest) for utility functions and trust score calculation
- API testing (Postman collections)
- End-to-end flow testing (User raises request → Mechanic accepts → Completes → Rated)
- Offline mode testing
- Cross-browser testing (Chrome, Firefox, Edge)
- Mobile browser testing

#### Week 11 (20–30 Oct) — Deployment and Documentation
- Docker containerization of backend
- Google Cloud Run deployment
- Firebase Hosting deployment of frontend
- Environment variables configuration in Cloud Run
- Domain configuration (if purchased)
- Final SESSION_NOTES.md review
- Project diary completion
- Phase-II report finalization
- Code freeze

---

## 12. Security Considerations

| Risk | Mitigation |
|------|-----------|
| API keys in code | All secrets in `.env`, never committed to Git |
| Unauthorized API access | JWT middleware on all protected routes |
| MongoDB injection | Mongoose schema validation + input sanitization |
| File upload abuse | Multer file type and size limits (images only, max 5MB) |
| DDoS on backend | Cloud Run auto-scaling + rate limiting middleware |
| Password exposure | bcryptjs hashing (salt rounds: 12) |
| HTTP header vulnerabilities | Helmet.js middleware |
| MongoDB open access | Production: restrict Atlas IPs to Cloud Run NAT IP |
| Mechanic impersonation | Admin-reviewed document verification before activation |
| OTP bypass | Firebase handles OTP validation — no custom OTP logic |

---

## 13. Constraints and Limitations

| Constraint | Detail |
|-----------|--------|
| MongoDB M0 storage limit | 512 MB — sufficient for academic demo, needs upgrade for production scale |
| MSG91 KYC | SMS sending to non-whitelisted numbers requires KYC completion (not done during development) |
| Google Maps API billing | Maps API has a free $200/month credit; needs monitoring in production |
| SMS via PWA | PWAs cannot send SMS programmatically — emergency SOS uses `sms:` URI (requires one user tap) |
| Offline tracking | Live mechanic tracking requires internet; offline mode only caches static mechanic list |
| iOS PWA limitations | Service Workers on iOS Safari have limited support — PWA install prompt not available on iOS |
| GCP Free Credits | Backend deployment uses GCP free credits (Cloud Run has a free tier — 2M requests/month) |

---

## 14. Tools and Development Environment

| Tool | Purpose |
|------|---------|
| VS Code | Primary code editor |
| Postman | API testing |
| Git + GitHub | Version control |
| MongoDB Compass | Local database inspection |
| Chrome DevTools | Debugging, PWA testing, Lighthouse audit |
| Node.js v24.13.1 | JavaScript runtime |
| npm v11.8.0 | Package manager |
| Windows 11 | Development OS |
| Google Cloud Console | Cloud Run and Firebase management |

---

## 15. File Structure

```
rapidfix/
├── client/                          # React Frontend (PWA)
│   ├── public/
│   ├── src/
│   │   ├── assets/                  # Images, icons
│   │   ├── components/              # Reusable UI components
│   │   │   ├── Button.jsx
│   │   │   ├── MapView.jsx
│   │   │   ├── MechanicCard.jsx
│   │   │   ├── StatusBadge.jsx
│   │   │   └── SOSButton.jsx
│   │   ├── pages/                   # Page-level components
│   │   │   ├── Login.jsx
│   │   │   ├── UserDashboard.jsx
│   │   │   ├── MechanicDashboard.jsx
│   │   │   ├── AdminPanel.jsx
│   │   │   ├── RequestTracking.jsx
│   │   │   └── MechanicProfile.jsx
│   │   ├── services/                # API and Firebase calls
│   │   │   ├── api.js               # Axios instance + interceptors
│   │   │   ├── socket.js            # Socket.IO client setup
│   │   │   ├── firebase.js          # Firebase SDK init
│   │   │   └── offline.js           # IndexedDB (idb) helpers
│   │   ├── hooks/                   # Custom React hooks
│   │   ├── context/                 # React Context (Auth, Location)
│   │   ├── App.jsx                  # Root component + Router
│   │   ├── main.jsx                 # Entry point
│   │   └── index.css                # Global styles
│   ├── vite.config.js
│   └── package.json
│
├── server/                          # Node.js Backend (Express)
│   ├── config/
│   │   ├── db.js                    # MongoDB Atlas connection
│   │   └── firebase-admin.js        # Firebase Admin SDK init
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── mechanicController.js
│   │   ├── requestController.js
│   │   └── adminController.js
│   ├── middleware/
│   │   ├── authMiddleware.js        # JWT verification
│   │   ├── roleMiddleware.js        # Role-based access (user/mechanic/admin)
│   │   ├── uploadMiddleware.js      # Multer file upload config
│   │   └── errorHandler.js         # Global error handler
│   ├── models/
│   │   ├── User.js
│   │   ├── Mechanic.js
│   │   ├── ServiceRequest.js
│   │   └── TrustScore.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── mechanicRoutes.js
│   │   ├── requestRoutes.js
│   │   └── adminRoutes.js
│   ├── services/
│   │   ├── smsService.js            # MSG91 SMS sender
│   │   ├── notificationService.js   # FCM push notifications
│   │   └── trustScoreService.js     # Trust score calculation logic
│   ├── socket/
│   │   └── socketHandlers.js        # Socket.IO event handlers
│   ├── server.js                    # Express app entry point
│   └── package.json
│
├── .env                             # Real credentials (NOT in Git)
├── .env.example                     # Template with placeholders (in Git)
├── .gitignore                       # Git exclusion rules
├── SESSION_NOTES.md                 # Development history log
├── PROJECT_REPORT.md                # This file
├── RapidFix_Phase2_Implementation_Plan.docx
├── RapidFix_Phase1_Report.docx
├── RapidFix_Project_Diary.docx
└── Gudelines forPhase1&II.pdf
```

---

## 16. Success Criteria

The project is considered successfully implemented when all of the following are demonstrated:

- [ ] User can register and log in with phone OTP
- [ ] Mechanic can register, upload documents, and be approved by admin
- [ ] User can raise a service request and see nearby verified mechanics on the map
- [ ] Mechanic receives SMS alert and push notification for new job
- [ ] Mechanic accepts job and user sees mechanic moving on the map in real time
- [ ] Job completes, user rates mechanic, trust score is updated
- [ ] App loads from cache when internet is disconnected (PWA offline mode)
- [ ] Emergency SOS opens native SMS with GPS coordinates
- [ ] Admin can approve/reject mechanics and view platform analytics
- [ ] Backend is deployed on Google Cloud Run and accessible via HTTPS
- [ ] Frontend is deployed on Firebase Hosting and accessible via HTTPS

---

## 17. References

1. Google Maps Platform Documentation — https://developers.google.com/maps
2. Firebase Documentation — https://firebase.google.com/docs
3. Socket.IO Documentation — https://socket.io/docs/v4/
4. MongoDB Atlas Documentation — https://www.mongodb.com/docs/atlas/
5. MSG91 API Documentation — https://docs.msg91.com/
6. Vite Documentation — https://vitejs.dev/guide/
7. React Documentation — https://react.dev/
8. Express.js Documentation — https://expressjs.com/
9. Mongoose Documentation — https://mongoosejs.com/docs/
10. VTU Major Project Guidelines — Phase I & II (BCB685)
11. idb Library — https://github.com/jakearchibald/idb
12. Web.dev PWA Guide — https://web.dev/progressive-web-apps/

---

*Report generated: 11 August 2026*
*Last updated: 11 August 2026*
*Status: Phase-II Implementation In Progress*
