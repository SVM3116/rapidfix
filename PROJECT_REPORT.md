# RapidFix — Detailed Project Report
## Trust-Based Real-Time Roadside Assistance Platform

> **Course:** Major Project Phase-II (BCB685)
> **Department:** Computer Science and Engineering
> **Institution:** Visvesvaraya Technological University, Belagavi
> **Academic Year:** 2025–26 | 7th Semester (B.E.)
> **Report Version:** 1.0 | Date: 12 August 2026

---

## Team Details

| Name | USN | Contribution |
|------|-----|-------------|
| Arihant V. Hachchambali | 2VX23CB008 | Backend Development, Database Design |
| Bheemanagouda Biradar | 2VX23CB013 | UI/UX Design, Frontend Development |
| Manoj Kumar V. | 2VX23CB028 | Full-Stack Development (Primary Coder), DevOps |
| Rohan Sanjay Sanadi | 2VX23CB040 | Testing, Documentation, Presentation |

**Project Guide:** Prof. P.V. Gajanan
**Implementation Period:** 11 August 2026 – 31 October 2026 (81 days)
**GitHub Repository:** https://github.com/SVM3116/rapidfix

---

## Table of Contents

1. Abstract
2. Introduction
3. Problem Statement
4. Literature Review and Gap Analysis
5. Objectives
6. Proposed System Overview
7. System Architecture
8. Technology Stack and Justification
9. Database Design
10. API Design
11. Module-wise Description
12. Real-Time Communication Design
13. Trust Score Algorithm
14. Offline Architecture (PWA)
15. Security Architecture
16. UI/UX Design Principles
17. Implementation Plan
18. Testing Strategy
19. Deployment Architecture
20. Future Enhancements
21. Constraints and Limitations
22. Development Environment
23. Complete File Structure
24. Success Criteria
25. References

---

## 1. Abstract

RapidFix is a trust-based, real-time roadside assistance platform designed specifically for Indian road conditions and user demographics. The platform addresses the critical gap between vehicle breakdown victims stranded on highways and rural roads, and the vast but unorganized sector of roadside mechanics operating across the country.

The system is built as a Progressive Web App (PWA) using a React frontend and a Node.js/Express backend, with MongoDB Atlas as the cloud database. It integrates Google Maps for real-time GPS tracking, Firebase for phone OTP authentication and push notifications, Socket.IO for WebSocket-based live communication, and MSG91 for transactional SMS delivery to mechanics.

RapidFix introduces a trust scoring mechanism that rates mechanics based on response time, job completion rate, and user feedback. Mechanics are required to submit government-issued identity documents for admin verification before they can appear in search results — creating a layer of accountability that no existing Indian roadside assistance platform provides.

The offline-first PWA architecture ensures core functionality remains available even in low-connectivity environments typical of highways and rural areas, using Service Workers and IndexedDB for caching. An emergency SOS feature enables users to send their GPS coordinates via native SMS without requiring internet access.

The platform is designed for deployment on Google Cloud Platform — the backend on Cloud Run (serverless container hosting) and the frontend on Firebase Hosting — providing auto-scaling, high availability, and zero infrastructure management overhead suitable for an academic project with production-grade ambitions.

---

## 2. Introduction

### 2.1 Background

India has one of the largest road networks in the world, with over 6.37 million kilometres of roads including national highways, state highways, and rural roads. Despite this, vehicle breakdown assistance infrastructure remains severely underdeveloped. A motorist experiencing a breakdown on a national highway has no standardized, reliable mechanism to locate and dispatch a certified mechanic to their location.

The existing informal system relies entirely on word-of-mouth referrals, roadside dhabas maintaining local mechanic contacts, or posting distress messages on family WhatsApp groups. These methods are unreliable, time-consuming, and carry no accountability — a mechanic who does poor work or overcharges faces zero consequences in the current system.

### 2.2 Context and Motivation

The team observed the following real-world problems that motivated the development of RapidFix:

- A vehicle breakdown on a national highway can leave a driver stranded for 2–5 hours because there is no way to locate the nearest available mechanic.
- Existing apps like JustDial list mechanics by phone number only — there is no real-time tracking, no trust score, and no way to know if the mechanic is even available.
- Women drivers in particular face safety concerns when stranded, with no way to verify the identity or credibility of a mechanic who arrives.
- The mechanic community itself has no professional platform — jobs arrive through random referrals, and there is no digital history of their work or earnings.

### 2.3 Project Vision

RapidFix envisions a future where a vehicle breakdown is not a crisis but a manageable inconvenience — where a driver can request help in under 60 seconds, track the mechanic approaching on a live map, and have confidence in the mechanic's identity and past performance through a verified trust score. The platform simultaneously empowers mechanics by giving them a professional digital presence and a structured job dispatch system.

---

## 3. Problem Statement

### 3.1 Core Problem

There is no platform in India that provides real-time, trust-verified, GPS-tracked roadside mechanic dispatch for vehicle breakdowns — particularly for non-accident scenarios such as flat tyres, engine failures, battery issues, and fuel exhaustion.

### 3.2 Specific Problems Identified

**Problem 1: No Real-Time Mechanic Visibility**
When a user calls a mechanic, they receive no information about the mechanic's current location, distance from the breakdown site, or estimated time of arrival. The user is left waiting with no certainty about whether help is actually on the way.

**Problem 2: No Mechanic Trust or Verification System**
Any person can claim to be a mechanic. There is no digital system in India that verifies a mechanic's identity (Aadhaar, licence), checks their skills, or tracks their service history. Users have no basis to evaluate mechanic quality before engaging.

**Problem 3: No Platform for Offline Environments**
Road conditions in India mean that many breakdown scenarios occur in areas with poor or no internet connectivity. Existing apps fail completely in such scenarios — they cannot load, display mechanic data, or allow users to send SOS signals.

**Problem 4: No Structured Job Dispatch for Mechanics**
Mechanics receive job leads only through informal networks. There is no centralized system that alerts them of jobs near their current location, allows them to accept/reject jobs professionally, or tracks their earnings and performance history.

**Problem 5: No Accountability After Service**
If a mechanic does poor work, overcharges, or behaves unprofessionally, there is no feedback mechanism. The lack of accountability perpetuates poor service quality in the unorganized sector.

**Problem 6: No Emergency Fallback**
When no mechanic is available or when internet connectivity is entirely lost, users have no structured emergency protocol — no curated emergency contacts, no SOS mechanism, no guidance on what to do next.

---

## 4. Literature Review and Gap Analysis

### 4.1 Review of Existing Platforms

#### 4.1.1 JustDial / Sulekha
- **What they do:** List mechanic businesses with phone numbers and customer reviews.
- **Limitations:** Static listings with no real-time tracking. Reviews are unverified and can be fake. No job dispatch system. No mechanic verification.

#### 4.1.2 Roadside Assistance via Motor Insurance Apps (HDFC ERGO, Bajaj Allianz)
- **What they do:** Provide towing service for accident vehicles as part of insurance packages.
- **Limitations:** Covers only accidents (not general breakdowns). Requires active insurance. No live tracking. Service limited to insured vehicles. Does not include roadside repairs.

#### 4.1.3 FleetX, Tata Motors Fleet Edge
- **What they do:** Fleet management and breakdown assistance for commercial vehicle fleets.
- **Limitations:** Exclusively for commercial fleet operators. Not available to individual vehicle owners. Requires subscription. No mechanic trust system.

#### 4.1.4 International Comparisons — AAA (USA), RAC (UK), NRMA (Australia)
- **What they do:** Comprehensive roadside assistance with GPS dispatch, certified mechanics, and real-time tracking.
- **Why not applicable to India:** These are membership-based organizations with decades of infrastructure investment. They operate in countries with highly organized mechanic guilds and fixed pricing. None of these services operate in India.

### 4.2 Research Papers Reviewed

| Paper | Finding | Relevance |
|-------|---------|-----------|
| "Real-time Vehicle Tracking using GPS and GSM" (IEEE 2022) | GPS + GSM can provide accurate vehicle location to within 5 metres | Validates our use of Geolocation API for mechanic tracking |
| "Trust and Reputation Systems in Peer-to-Peer Networks" (ACM 2021) | Weighted multi-factor scoring produces more accurate reputation than simple averages | Basis for our weighted trust score algorithm |
| "Progressive Web Apps for Developing Markets" (Google Web.dev 2023) | PWAs reduce data usage by 75% and improve load times in low-connectivity areas | Validates PWA choice for Indian highway conditions |
| "OTP-based Authentication for Low-literacy Users in India" (UIDAI Research 2022) | Phone OTP eliminates the need for passwords, which are difficult for low-literacy users | Validates Firebase Phone Auth as the authentication method |

### 4.3 Identified Literature Gaps

**Gap 1:** No published research addresses real-time mechanic dispatch specifically for India's unorganized mechanic sector, which operates without fixed workshops, defined service areas, or professional registration.

**Gap 2:** No platform currently combines government ID verification (Aadhaar) with a trust scoring mechanism in the roadside assistance domain.

**Gap 3:** Offline-first architecture for emergency service apps has not been studied in the context of Indian highway breakdown scenarios where connectivity can be lost for extended distances.

**Gap 4:** The two-sided platform model (user-facing + mechanic-facing) for the Indian roadside assistance context has not been academically explored or implemented as a consumer product.

---

## 5. Objectives

### 5.1 Primary Objectives

1. **Real-Time Mechanic Tracking:** Build a live GPS tracking system using WebSockets (Socket.IO) and Google Maps that shows the mechanic's position updating in real time on the user's screen, with ETA calculated via Google Distance Matrix API.

2. **Trust Score System:** Implement a weighted multi-factor trust score (0.0–5.0) for each mechanic, calculated from user ratings (60%), job response time (20%), and job completion rate (20%). The score must be recalculated after every completed job and displayed prominently on mechanic profiles.

3. **Mechanic Verification Workflow:** Build an admin-reviewed document verification system where mechanics upload Aadhaar and driving licence images. Only admin-approved mechanics appear in user search results.

4. **Offline-First PWA:** Implement a Service Worker to cache the React app shell and a IndexedDB-based cache for mechanic data, ensuring core functionality is available without internet connectivity.

5. **Multi-Channel Mechanic Notification:** Alert nearby mechanics about new service requests through both SMS (MSG91 for immediate reach on any phone) and Web Push Notifications (Firebase Cloud Messaging for smartphones with the app installed).

6. **Firebase Phone OTP Authentication:** Implement password-free login using phone number + OTP, suitable for all literacy levels and requiring no email address.

7. **Admin Dashboard:** Build a full admin panel for mechanic verification management, platform analytics, and trust score oversight.

8. **Cloud Deployment:** Deploy the complete application on Google Cloud Platform — backend on Cloud Run, frontend on Firebase Hosting.

### 5.2 Secondary Objectives

9. Implement a structured job lifecycle (Pending → Assigned → In Progress → Completed → Rated) with real-time status updates via Socket.IO.
10. Build an Emergency SOS feature that sends GPS coordinates via native SMS without requiring internet.
11. Implement Google Maps integration with mechanic markers, proximity search, and route visualization.
12. Ensure the application passes Lighthouse PWA audit with a score above 90.

---

## 6. Proposed System Overview

### 6.1 System Description

RapidFix is a three-sided platform serving three distinct user types simultaneously:

### 6.2 User Side (Vehicle Owner / Driver)

The user is any vehicle owner whose vehicle has broken down or requires immediate roadside mechanical assistance. Their journey through the platform:

1. **Registration & Login:** The user opens the RapidFix web app on any browser (no installation required). They enter their phone number and receive an OTP via Firebase Authentication. On verification, they are issued a JWT access token.

2. **Raising a Service Request:** The user selects the type of issue (flat tyre, engine problem, electrical failure, battery, towing, or other), optionally adds a description, and the app automatically detects their GPS location using the Geolocation API. They submit the request.

3. **Mechanic Discovery:** The backend performs a MongoDB geospatial query to find all verified, active mechanics within a 5km radius. The top 3 are notified via SMS and push notification simultaneously. The user sees a list of nearby mechanics sorted by trust score and distance on a Google Map.

4. **Real-Time Tracking:** Once a mechanic accepts the job, a Socket.IO room is created for the user-mechanic pair. The mechanic's device emits GPS coordinates every 5 seconds. The user sees a moving marker on the map with a recalculating ETA.

5. **Service Completion & Rating:** After the mechanic marks the job complete, the user is prompted to rate the mechanic (1–5 stars) and optionally write a review. This rating immediately updates the mechanic's trust score.

6. **Offline Usage:** If the user loses internet, the app loads from the Service Worker cache. The last fetched list of nearby mechanics is available from IndexedDB. The SOS button remains fully functional via native SMS.

### 6.3 Mechanic Side

The mechanic is a professional roadside mechanic who registers on the platform to receive job leads:

1. **Registration:** The mechanic submits their name, phone number, specialization categories (e.g., puncture, engine, electrical, towing), supported vehicle types (2-wheeler, 4-wheeler, truck), and uploads verification documents (Aadhaar image, driving licence image) via the platform.

2. **Admin Verification:** The mechanic account is created with `verificationStatus: pending`. The mechanic does not appear in any user searches until an admin approves their documents.

3. **Going Active:** Once approved, the mechanic can toggle their status to "Active" on their dashboard. When active, their GPS location is shared with the backend (updated every 5 seconds) and they become discoverable in proximity searches.

4. **Receiving Jobs:** When a user raises a request near them, the mechanic receives both an SMS alert (works on any phone) and a push notification (if the app is open or installed). They see the user's location, issue type, and description.

5. **Job Management:** The mechanic accepts or rejects the job. On acceptance, they begin navigation using their preferred maps app. They update job status: On the Way → Arrived → In Progress → Completed.

6. **Trust Score Growth:** Each completed and rated job contributes to the mechanic's trust score. Higher trust scores increase ranking in user search results, leading to more job opportunities.

### 6.4 Admin Side

The admin is a platform operator who manages mechanic verification and monitors platform health:

1. **Mechanic Verification:** Reviews submitted documents (Aadhaar, driving licence) via the admin dashboard. Approves or rejects applications with a reason.
2. **Platform Analytics:** Views daily request counts, average response times, trust score distributions, and geographic demand heatmaps.
3. **Dispute Management:** Can override trust scores if evidence of fraud or genuine dispute is provided.
4. **Account Management:** Can deactivate mechanic accounts for policy violations.

---

## 7. System Architecture

### 7.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      CLIENT LAYER (PWA)                                  │
│                                                                          │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────┐  ┌───────────┐  │
│  │ React 18 UI  │  │ Google Maps  │  │ Firebase SDK  │  │ IndexedDB │  │
│  │ (Vite + PWA) │  │ JavaScript   │  │ Auth + FCM    │  │ (Offline  │  │
│  │              │  │ API          │  │ + Storage     │  │  Cache)   │  │
│  └──────────────┘  └──────────────┘  └───────────────┘  └───────────┘  │
│                                                                          │
│  Service Worker (App Shell Cache)    Axios (HTTP)  Socket.IO Client      │
└────────────────────────┬──────────────────────────────┬─────────────────┘
                         │ HTTPS REST API               │ WebSocket (WSS)
                         │                              │
┌────────────────────────▼──────────────────────────────▼─────────────────┐
│                     BACKEND LAYER (Google Cloud Run)                      │
│                                                                          │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │                     Express.js Application                       │    │
│  │                                                                  │    │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌──────────┐  │    │
│  │  │   Auth     │  │ Mechanics  │  │  Requests  │  │  Admin   │  │    │
│  │  │  Routes    │  │  Routes    │  │  Routes    │  │  Routes  │  │    │
│  │  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘  └────┬─────┘  │    │
│  │        │               │               │              │         │    │
│  │  ┌─────▼───────────────▼───────────────▼──────────────▼─────┐  │    │
│  │  │                    Controllers Layer                       │  │    │
│  │  └─────────────────────────┬──────────────────────────────────┘  │    │
│  │                            │                                    │    │
│  │  ┌─────────────────────────▼──────────────────────────────┐  │    │
│  │  │  Middleware: authMiddleware | roleMiddleware | Multer   │  │    │
│  │  │              helmet | morgan | cors | errorHandler      │  │    │
│  │  └────────────────────────────────────────────────────────┘  │    │
│  └─────────────────────────────────────────────────────────────────┘    │
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │                  Socket.IO Server                                 │   │
│  │  Rooms: {requestId}  Events: mechanic-location, job-assigned,    │   │
│  │          job-status-update, request-cancelled                     │   │
│  └──────────────────────────────────────────────────────────────────┘   │
└───────────────┬────────────────────────────────┬────────────────────────┘
                │                                │
    ┌───────────▼──────────┐         ┌───────────▼──────────┐
    │   MongoDB Atlas       │         │   Firebase Services   │
    │   (Mumbai Region)     │         │                       │
    │                       │         │  Firebase Auth        │
    │  Collections:         │         │  Firebase FCM         │
    │  - users              │         │  Firebase Storage     │
    │  - mechanics          │         │                       │
    │  - servicerequests    │         └───────────────────────┘
    │  - trustscores        │
    │                       │         ┌───────────────────────┐
    │  Indexes:             │         │   MSG91 SMS Gateway   │
    │  - location (2dsphere)│         │   (India SMS Delivery)│
    │  - phone (unique)     │         └───────────────────────┘
    └───────────────────────┘
```

### 7.2 Request-Response Flow (Standard API Call)

```
Browser (React)
    │
    │ 1. axios.get('/api/mechanics/nearby', { headers: { Authorization: 'Bearer <JWT>' }})
    ▼
Express Server (server.js)
    │
    │ 2. morgan logs: GET /api/mechanics/nearby 200 12ms
    │ 3. cors middleware validates Origin header
    │ 4. authMiddleware verifies JWT signature + expiry
    ▼
mechanicController.getNearby()
    │
    │ 5. Extracts lat, lng, radius from req.query
    │ 6. Mongoose query:
    │    Mechanic.find({
    │      verificationStatus: 'approved',
    │      isActive: true,
    │      location: { $near: { $geometry: { type: 'Point', coordinates: [lng, lat] },
    │                  $maxDistance: 5000 } }
    │    })
    ▼
MongoDB Atlas (rapidfix DB)
    │
    │ 7. Geospatial index lookup
    │ 8. Returns sorted mechanic documents
    ▼
mechanicController
    │
    │ 9. Calculate distance for each mechanic
    │ 10. Format response JSON
    ▼
Browser (React)
    │ 11. Updates mechanic markers on Google Map
```

### 7.3 Real-Time Location Flow (Socket.IO)

```
Mechanic Browser                    Server                    User Browser
      │                               │                            │
      │ emit('join-room', requestId)  │                            │
      │──────────────────────────────►│                            │
      │                               │ socket.join(requestId)     │
      │                               │                            │
      │                               │ emit('join-room', requestId│
      │                               │◄───────────────────────────│
      │                               │ socket.join(requestId)     │
      │                               │                            │
      │ [Every 5 seconds]             │                            │
      │ emit('mechanic-location',     │                            │
      │      { lat, lng })            │                            │
      │──────────────────────────────►│                            │
      │                               │ io.to(requestId).emit(     │
      │                               │   'mechanic-location',     │
      │                               │   { lat, lng })            │
      │                               │───────────────────────────►│
      │                               │                            │ Updates marker
      │                               │                            │ on Google Map
      │                               │                            │ Recalculates ETA
```

---

## 8. Technology Stack and Justification

### 8.1 Frontend Technologies

#### React 18 (via Vite)
React is a component-based JavaScript UI library maintained by Meta. Version 18 introduces concurrent rendering, which improves perceived performance by allowing React to interrupt, pause, and resume rendering work. Vite is used as the build tool because it starts the development server in under 1 second using native ES modules, and produces highly optimized production bundles with tree-shaking and code splitting.

**Why React over alternatives:** Vue.js and Angular are comparable alternatives. React was chosen because: (1) it has the largest ecosystem and community for third-party integrations like Google Maps and Firebase, (2) the team has prior exposure to React from Phase-I, and (3) the component model fits the multi-dashboard architecture of RapidFix.

#### react-router-dom v6
Handles client-side navigation between the Login page, User Dashboard, Mechanic Dashboard, Admin Panel, Request Tracking screen, and Mechanic Profile pages. v6 introduces the `<Outlet>` pattern for nested layouts and the `useNavigate` hook for programmatic navigation, both of which are used in RapidFix's protected route implementation.

#### axios
HTTP client for making API requests from React to the Express backend. Chosen over the native fetch API because axios provides: (1) automatic JSON serialization/deserialization, (2) request and response interceptors for attaching JWT tokens and handling 401 errors globally, (3) better error handling with descriptive error objects, and (4) request cancellation (used when a user navigates away during a pending request).

#### socket.io-client v4
The browser-side counterpart to the Socket.IO server. Establishes a persistent bidirectional WebSocket connection to the backend for real-time mechanic location updates and job status events. Falls back to HTTP long-polling if WebSockets are not supported by the network/proxy.

#### idb v8
A clean, Promise-based wrapper around the browser's IndexedDB API. IndexedDB is a low-level transactional database built into all modern browsers, capable of storing structured JavaScript objects offline. `idb` eliminates the verbose callback-based native IndexedDB API, replacing it with async/await syntax. Used in RapidFix to cache the nearby mechanic list for offline access.

#### Firebase SDK v11
Provides: (1) Firebase Authentication for phone number OTP login — handles OTP generation, delivery, and verification entirely server-side, making it resistant to common OTP bypass attacks. (2) Firebase Cloud Messaging for web push notifications to mechanics. (3) Firebase Storage for uploading and retrieving mechanic verification documents (Aadhaar, driving licence).

### 8.2 Backend Technologies

#### Node.js v24 LTS
JavaScript runtime for the backend. Chosen for JavaScript throughout the stack (frontend + backend) to reduce context switching for the development team, share utility code between client and server where applicable, and leverage the vast npm ecosystem.

#### Express.js v4
Minimalist HTTP framework for Node.js. Express provides: route definition, middleware pipeline, request/response abstractions, and error handling. It is intentionally unopinionated — it adds only what is needed without imposing a rigid application structure, making it suitable for defining a custom API architecture.

#### Mongoose v8
MongoDB Object Document Mapper for Node.js. Adds schema enforcement, validation, type casting, virtuals, pre/post hooks, and relationship population on top of MongoDB's schemaless documents. Critical for RapidFix because: (1) Mechanic documents have complex nested structures (documents object, location coordinates, specialization arrays) that benefit from schema validation. (2) Pre-save hooks are used to hash passwords before storage. (3) The `populate()` method is used to join User and ServiceRequest collections in trust score queries.

#### Socket.IO v4
Real-time bidirectional event-based communication library. Socket.IO uses WebSockets as the primary transport but automatically falls back to HTTP long-polling if WebSockets fail (common behind corporate proxies or on restrictive mobile networks). The room system is used to create isolated communication channels per service request — only the matched user and mechanic receive location updates for their specific job.

#### JSON Web Tokens (jsonwebtoken)
JWT is used for stateless API authentication. After a user verifies their phone OTP with Firebase, the backend issues a JWT signed with the JWT_SECRET key. The token contains the user's ID, role (user/mechanic/admin), and expiration time. On every subsequent API request, the frontend sends this JWT in the Authorization header. The authMiddleware verifies the signature — no database lookup required, making authentication O(1) for every protected request.

#### bcryptjs
Implements the bcrypt password hashing algorithm. Although RapidFix uses OTP-based login (no passwords), bcryptjs is included for future admin account creation where passwords may be needed. Bcrypt is deliberately slow (configurable cost factor) to resist brute-force attacks.

#### Multer
Middleware for handling multipart/form-data requests — the format used for file uploads. Multer parses uploaded files from the HTTP request and makes them available as `req.files`. In RapidFix, it handles mechanic document uploads (Aadhaar, driving licence images) before they are forwarded to Firebase Storage. File type validation (images only) and size limits (5MB per file) are enforced.

#### Helmet.js
Sets secure HTTP response headers to protect against common web vulnerabilities: (1) `Content-Security-Policy` — prevents XSS attacks by restricting script sources. (2) `X-Frame-Options` — prevents clickjacking. (3) `X-Content-Type-Options` — prevents MIME-type sniffing. (4) `Strict-Transport-Security` — forces HTTPS connections. (5) `X-XSS-Protection` — legacy XSS filter for older browsers.

#### Morgan
HTTP request logger middleware. Logs every request to the terminal in format: `METHOD URL STATUS RESPONSE_TIME`. Invaluable during development for monitoring API call patterns and identifying slow endpoints.

#### dotenv
Loads environment variables from the `.env` file into `process.env` at startup. Ensures all secrets (database credentials, API keys, JWT secret) are kept out of the codebase and source control.

### 8.3 Database

#### MongoDB Atlas (M0 Free Tier)
MongoDB is a document database that stores data as BSON (Binary JSON) documents. Selected over relational databases (MySQL, PostgreSQL) because: (1) RapidFix data is hierarchical and varies per document (mechanic documents have different fields depending on what they submitted). (2) Geospatial indexing is a first-class feature in MongoDB — the `2dsphere` index enables proximity queries with a single line of code. (3) The flexible schema allows adding new fields during development without database migrations. Atlas provides managed hosting with automatic backups, monitoring, and horizontal scaling.

#### IndexedDB (Browser, via idb)
Client-side offline database. Stores up to hundreds of megabytes of structured data in the browser, persisting across page reloads and browser restarts. Used to cache the last-fetched nearby mechanic list so the app remains useful when internet is unavailable.

### 8.4 Cloud and Third-Party Services

#### Google Cloud Run
Serverless container hosting. The Express backend is containerized using Docker and deployed to Cloud Run. Cloud Run: (1) automatically scales from 0 to N instances based on incoming traffic, (2) requires zero server management, (3) provides HTTPS with a Google-managed SSL certificate, (4) has a generous free tier (2 million requests/month, 360,000 GB-seconds of compute).

#### Firebase Hosting
CDN-powered static hosting for the React PWA. Provides global CDN distribution, automatic HTTPS, custom domain support, and one-command deployment (`firebase deploy`). Pages load from the nearest CDN edge node, providing fast load times globally.

#### Firebase Authentication
Managed phone OTP authentication service. Handles: (1) Sending OTP via SMS to the user's phone, (2) OTP verification, (3) Creating a Firebase User account, (4) Issuing a Firebase ID token. The backend validates this Firebase ID token using the Firebase Admin SDK before issuing its own JWT. This two-token approach separates authentication (Firebase's responsibility) from authorization (the backend's responsibility).

#### Firebase Cloud Messaging (FCM)
Cross-platform push notification service. Mechanics receive push notifications on their device when a new job is assigned. FCM works for web apps (using service workers) and native apps. Notifications are delivered even when the app is in the background or the browser is closed.

#### Firebase Storage *(Deferred to Deployment Phase — Day 52)*
Firebase Storage (Google Cloud Storage bucket integrated with Firebase) is planned for storing mechanic verification document images in production. However, Firebase Storage requires the Blaze (pay-as-you-go) billing plan, which was not activated during the development phase to avoid requiring billing account setup for an academic project.

**Development approach (Days 4–51):** Multer stores uploaded files in `server/uploads/` on the local development machine. This directory is excluded from Git via `.gitignore`.

**Production approach (Day 52+):** When deploying to Google Cloud Run, the `server/uploads/` directory does not persist between container restarts (stateless containers). At that point, the project will be upgraded to Firebase Blaze plan and `uploadMiddleware.js` will be updated to pipe files directly to Firebase Storage. The free quota (5GB storage, 1GB/day downloads) is sufficient for academic-scale usage with no actual charges expected.

#### MSG91
Indian SMS gateway providing Transactional SMS delivery. Transactional SMS bypasses DND (Do Not Disturb) registry filtering — critical for mechanic job alert SMS since mechanics may have DND enabled. MSG91 provides a REST API that accepts POST requests with the Auth Key, phone number, and message content. Pricing: approximately ₹0.15–0.20 per SMS on the paid plan (₹50 trial credit available).

#### Google Maps JavaScript API
Provides: (1) Map display with custom markers for mechanics, (2) User location centering, (3) Mechanic route visualization (Directions API), (4) Driving distance and ETA calculation (Distance Matrix API), (5) Reverse geocoding (converting coordinates to readable addresses).

---

## 9. Database Design

### 9.1 Collections Overview

RapidFix uses 4 MongoDB collections: `users`, `mechanics`, `servicerequests`, `trustscores`.

### 9.2 Users Collection

```javascript
{
  _id: ObjectId,                    // Auto-generated unique identifier
  firebaseUID: String,              // Firebase Authentication UID (unique)
  phone: String,                    // Mobile number with country code (+91XXXXXXXXXX)
  name: String,                     // Full name (optional at registration)
  role: {                           // Platform role
    type: String,
    enum: ['user', 'mechanic', 'admin'],
    default: 'user'
  },
  location: {                       // Last known GPS location (GeoJSON)
    type: { type: String, default: 'Point' },
    coordinates: [Number]           // [longitude, latitude]
  },
  fcmToken: String,                 // Firebase Cloud Messaging token (for push notifications)
  isActive: Boolean,                // Account active status
  createdAt: Date,                  // Account creation timestamp
  updatedAt: Date                   // Last profile update timestamp
}
// Indexes: firebaseUID (unique), phone (unique), role
```

### 9.3 Mechanics Collection

```javascript
{
  _id: ObjectId,
  userId: ObjectId,                 // Reference to users._id
  name: String,                     // Full name (required)
  phone: String,                    // Contact number
  profilePhoto: String,             // Firebase Storage URL
  specialization: [{                // Service types offered
    type: String,
    enum: ['puncture', 'engine', 'electrical', 'battery', 'towing', 'general']
  }],
  vehicleTypes: [{                  // Vehicle types serviced
    type: String,
    enum: ['2-wheeler', '3-wheeler', '4-wheeler', 'truck', 'bus']
  }],
  serviceRadius: {                  // Maximum distance mechanic is willing to travel (km)
    type: Number,
    default: 5
  },
  documents: {
    aadhaar: {
      url: String,                  // Firebase Storage URL
      uploadedAt: Date
    },
    drivingLicence: {
      url: String,
      uploadedAt: Date
    },
    vehicleRC: {                    // Optional
      url: String,
      uploadedAt: Date
    }
  },
  verificationStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  verificationNote: String,         // Admin's note on approval/rejection
  verifiedAt: Date,                 // Timestamp of admin verification
  verifiedBy: ObjectId,            // Admin user who verified
  isActive: {                       // Whether mechanic is currently accepting jobs
    type: Boolean,
    default: false
  },
  location: {                       // Current GPS location (updated every 5s when active)
    type: { type: String, default: 'Point' },
    coordinates: [Number]           // [longitude, latitude]
  },
  trustScore: {                     // Current trust score (0.0 - 5.0)
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  totalJobs: { type: Number, default: 0 },
  completedJobs: { type: Number, default: 0 },
  cancelledJobs: { type: Number, default: 0 },
  totalEarnings: { type: Number, default: 0 },
  averageResponseTime: Number,      // Average minutes to accept a job
  fcmToken: String,                 // For push notifications
  createdAt: Date,
  updatedAt: Date
}
// Indexes: location (2dsphere), userId (unique), verificationStatus, isActive
```

### 9.4 ServiceRequests Collection

```javascript
{
  _id: ObjectId,
  userId: ObjectId,                 // Reference to users._id (requester)
  mechanicId: ObjectId,            // Reference to mechanics._id (assigned mechanic)
  issueType: {
    type: String,
    enum: ['puncture', 'engine', 'electrical', 'battery', 'towing', 'other'],
    required: true
  },
  description: String,             // User's description of the problem
  userLocation: {                  // User's GPS coordinates at time of request
    type: { type: String, default: 'Point' },
    coordinates: [Number]          // [longitude, latitude]
  },
  userAddress: String,             // Human-readable address (reverse geocoded)
  status: {
    type: String,
    enum: ['pending', 'assigned', 'on-way', 'arrived', 'in-progress', 'completed', 'cancelled'],
    default: 'pending'
  },
  statusHistory: [{                // Full audit trail of all status changes
    status: String,
    timestamp: Date,
    note: String                   // Optional note (e.g., "Mechanic arrived 10 mins early")
  }],
  notifiedMechanics: [ObjectId],   // All mechanics who received alerts for this request
  rejectedMechanics: [ObjectId],   // Mechanics who rejected this job
  estimatedArrival: Number,        // ETA in minutes (updated from Distance Matrix API)
  actualArrivalTime: Date,         // Timestamp when mechanic marked "Arrived"
  startTime: Date,                 // Timestamp when mechanic marked "In Progress"
  completionTime: Date,            // Timestamp when mechanic marked "Completed"
  fare: {
    estimated: Number,             // Estimated fare shown to user before service
    final: Number,                 // Final agreed fare after completion
    currency: { type: String, default: 'INR' }
  },
  rating: {
    score: Number,                 // User's rating (1-5)
    review: String,                // User's text review
    ratedAt: Date
  },
  mechanic_rating_of_user: {       // Future feature: mechanic rates user behaviour
    score: Number,
    ratedAt: Date
  },
  isSOS: { type: Boolean, default: false },  // Was this raised as an SOS request?
  createdAt: Date,
  updatedAt: Date
}
// Indexes: userId, mechanicId, status, createdAt, userLocation (2dsphere)
```

### 9.5 TrustScores Collection

```javascript
{
  _id: ObjectId,
  mechanicId: ObjectId,            // Reference to mechanics._id
  userId: ObjectId,                // Reference to users._id (who rated)
  requestId: ObjectId,             // Reference to servicerequests._id
  rating: {                        // User rating component (1-5)
    type: Number,
    min: 1,
    max: 5,
    required: true
  },
  review: String,                  // User's written review
  responseTime: Number,            // Minutes from notification to acceptance
  completionRate: Boolean,         // Was the job completed (vs abandoned)?
  computedScore: Number,           // Weighted score contribution of this record
  weightBreakdown: {               // For audit/transparency
    userRating: Number,            // Rating * 0.60
    responseScore: Number,         // Derived from responseTime * 0.20
    completionScore: Number        // Boolean to 0/1 * 0.20
  },
  createdAt: Date
}
// Indexes: mechanicId, requestId (unique), createdAt
```

### 9.6 Geospatial Indexing

The `location` field in both `users` and `mechanics` collections uses a GeoJSON `Point` format and is indexed with a `2dsphere` index. This enables the MongoDB `$near` operator to find mechanics within a specified radius:

```javascript
Mechanic.find({
  verificationStatus: 'approved',
  isActive: true,
  location: {
    $near: {
      $geometry: {
        type: 'Point',
        coordinates: [userLongitude, userLatitude]
      },
      $maxDistance: 5000  // metres (5km)
    }
  }
})
```

The `$near` operator returns results sorted by distance from the query point, eliminating the need for a manual sort. MongoDB's 2dsphere index uses a B-tree structure optimized for spherical geometry (accounting for Earth's curvature), providing accurate distances even for longer ranges.

---

## 10. API Design

### 10.1 API Architecture Principles

All API endpoints follow RESTful conventions:
- Resources are nouns (`/mechanics`, `/requests`), not verbs
- HTTP methods define the action: GET (read), POST (create), PATCH (update), DELETE (remove)
- All responses are JSON with consistent structure: `{ data, message, error }`
- Authentication: Bearer JWT token in Authorization header
- Versioning: All endpoints prefixed with `/api/` (future versioning: `/api/v2/`)

### 10.2 Authentication Routes (`/api/auth`)

| Method | Endpoint | Auth | Body | Response | Description |
|--------|----------|------|------|----------|-------------|
| POST | `/api/auth/verify-otp` | None | `{ firebaseToken }` | `{ token, user }` | Verify Firebase token, issue JWT |
| GET | `/api/auth/me` | JWT | — | `{ user }` | Get current user profile |
| POST | `/api/auth/refresh` | JWT | — | `{ token }` | Refresh expired JWT |
| POST | `/api/auth/logout` | JWT | — | `{ message }` | Invalidate FCM token on logout |

### 10.3 Mechanic Routes (`/api/mechanics`)

| Method | Endpoint | Auth | Body/Query | Description |
|--------|----------|------|-----------|-------------|
| POST | `/api/mechanics/register` | JWT (user) | multipart/form-data | Register as mechanic, upload documents |
| GET | `/api/mechanics/nearby` | JWT | `?lat=&lng=&radius=` | Get nearby verified mechanics |
| GET | `/api/mechanics/:id` | JWT | — | Get mechanic profile and trust scores |
| PATCH | `/api/mechanics/location` | JWT (mechanic) | `{ lat, lng }` | Update live GPS location |
| PATCH | `/api/mechanics/status` | JWT (mechanic) | `{ isActive }` | Toggle active/inactive |
| PATCH | `/api/mechanics/fcm-token` | JWT (mechanic) | `{ fcmToken }` | Update FCM push token |
| GET | `/api/mechanics/profile` | JWT (mechanic) | — | Mechanic's own dashboard data |

### 10.4 Service Request Routes (`/api/requests`)

| Method | Endpoint | Auth | Body | Description |
|--------|----------|------|------|-------------|
| POST | `/api/requests` | JWT (user) | `{ issueType, description, location }` | Create new service request |
| GET | `/api/requests/:id` | JWT | — | Get request details |
| PATCH | `/api/requests/:id/accept` | JWT (mechanic) | — | Mechanic accepts job |
| PATCH | `/api/requests/:id/reject` | JWT (mechanic) | — | Mechanic rejects job |
| PATCH | `/api/requests/:id/status` | JWT (mechanic) | `{ status, note }` | Update job status |
| PATCH | `/api/requests/:id/cancel` | JWT (user) | `{ reason }` | User cancels request |
| POST | `/api/requests/:id/rate` | JWT (user) | `{ score, review }` | Submit post-service rating |
| GET | `/api/requests/user/history` | JWT (user) | `?page=&limit=` | User's request history |
| GET | `/api/requests/mechanic/history` | JWT (mechanic) | `?page=&limit=` | Mechanic's job history |

### 10.5 Admin Routes (`/api/admin`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/admin/mechanics/pending` | JWT (admin) | List pending verification requests |
| GET | `/api/admin/mechanics/approved` | JWT (admin) | List all approved mechanics |
| PATCH | `/api/admin/mechanics/:id/verify` | JWT (admin) | Approve or reject mechanic |
| GET | `/api/admin/requests/active` | JWT (admin) | All active service requests |
| GET | `/api/admin/analytics` | JWT (admin) | Platform usage statistics |
| PATCH | `/api/admin/mechanics/:id/trustscore` | JWT (admin) | Override trust score |
| DELETE | `/api/admin/mechanics/:id` | JWT (admin) | Deactivate mechanic account |

### 10.6 Socket.IO Events

| Event | Direction | Payload | Description |
|-------|-----------|---------|-------------|
| `join-request-room` | Client → Server | `{ requestId }` | Join tracking room |
| `leave-request-room` | Client → Server | `{ requestId }` | Leave tracking room |
| `mechanic-location` | Client → Server | `{ lat, lng, requestId }` | Mechanic emits GPS |
| `mechanic-location` | Server → Client | `{ lat, lng, timestamp }` | Forwarded to user |
| `job-assigned` | Server → Client | `{ request }` | New job alert to mechanic |
| `job-accepted` | Server → Client | `{ mechanic }` | Notify user mechanic accepted |
| `job-status-update` | Server → Client | `{ status, timestamp }` | Status change broadcast |
| `request-cancelled` | Server → Client | `{ reason }` | Job cancellation broadcast |
| `mechanic-disconnected` | Server → Client | — | Notify user of mechanic disconnect |

---

## 11. Module-wise Description

### 11.1 Authentication Module

**Responsibility:** Secure user identity verification and session management.

**Flow:**
1. User enters phone number in React UI
2. Firebase Authentication sends OTP to phone via Firebase-managed SMS
3. User enters OTP; Firebase verifies and returns Firebase ID Token
4. Frontend sends Firebase ID Token to `POST /api/auth/verify-otp`
5. Backend verifies token using Firebase Admin SDK (`auth.verifyIdToken()`)
6. Backend looks up or creates a User document in MongoDB
7. Backend issues a JWT (`jsonwebtoken.sign({ userId, role }, JWT_SECRET, { expiresIn: '7d' })`)
8. Frontend stores JWT in localStorage
9. Every subsequent API request includes JWT in `Authorization: Bearer <token>` header
10. `authMiddleware` verifies JWT signature and attaches `req.user` to the request object

**Security measures:** JWT expiry (7 days), token refresh endpoint, logout clears FCM token.

### 11.2 Mechanic Discovery Module

**Responsibility:** Finding the most suitable mechanics for a given breakdown location.

**Algorithm:**
1. User submits request with GPS coordinates
2. Backend performs geospatial query: `$near` within configurable radius (default 5km)
3. Filters: `verificationStatus: 'approved'`, `isActive: true`, specialization match (if specified)
4. Results sorted by distance (ascending) by MongoDB's `$near` operator
5. Secondary sort: by trust score (descending) for mechanics at equal distances
6. Top 3 results sent SMS alert via MSG91
7. All results sent push notification via FCM
8. Frontend receives full list with distance and trust score for map display

### 11.3 Real-Time Tracking Module

**Responsibility:** Live GPS location sharing between mechanic and user during an active job.

**Implementation:**
- When mechanic accepts a job, both mechanic and user join Socket.IO room named by `requestId`
- Mechanic's browser calls `navigator.geolocation.watchPosition()` for continuous GPS updates
- Each GPS update is emitted via Socket.IO to the room
- Server forwards updates to all room members (only the matched user)
- User's Google Map updates the mechanic marker using `marker.setPosition({ lat, lng })`
- Google Distance Matrix API is called on each update to recalculate ETA
- Room is closed when job is marked `completed` or `cancelled`

### 11.4 Trust Score Module

**Responsibility:** Maintaining mechanic reputation based on multi-factor performance data.

See Section 13 for the complete algorithm description.

### 11.5 Notification Module

**Responsibility:** Delivering time-critical job alerts to mechanics through multiple channels.

**SMS via MSG91:**
```
POST https://api.msg91.com/api/v5/otp (custom template)
Headers: { authkey: MSG91_AUTH_KEY }
Body: { mobile: mechanicPhone, message: "New job near you: Flat tyre, 1.2km away. Accept: [link]" }
```

**Push via FCM:**
```javascript
admin.messaging().send({
  token: mechanic.fcmToken,
  notification: { title: 'New Job Alert', body: 'Flat tyre, 1.2km away' },
  data: { requestId: request._id.toString(), type: 'job_assigned' }
})
```

Both channels are triggered simultaneously. SMS ensures delivery even on basic phones without the app installed. FCM provides rich notifications with deep-linking to the job acceptance screen.

### 11.6 Admin Verification Module

**Responsibility:** Human review of mechanic identity documents.

**Flow:**
1. Mechanic uploads Aadhaar + Driving Licence via the registration form
2. Files are uploaded to Firebase Storage (secure, not public)
3. Mechanic document record is created with `verificationStatus: 'pending'`
4. Admin sees a list of pending verifications with download links to documents
5. Admin reviews documents and clicks Approve or Reject with a note
6. `verificationStatus` updated to `approved` or `rejected`
7. If approved: mechanic can now go Active and appear in searches
8. If rejected: mechanic sees rejection reason and can resubmit

---

## 12. Real-Time Communication Design

### 12.1 Why WebSockets over Polling

Polling is a technique where the client repeatedly sends HTTP requests to check for new data (e.g., "Has the mechanic moved?" every 2 seconds). This generates 30 HTTP requests per minute per user — wasteful in terms of bandwidth, battery, and server load.

WebSockets establish a single persistent TCP connection that remains open for the duration of the session. Both client and server can send messages at any time without a new connection. For live location tracking with updates every 5 seconds, WebSockets reduce network overhead by approximately 95% compared to polling.

### 12.2 Socket.IO Room Architecture

Socket.IO's room system creates isolated namespaces where only joined sockets receive events. In RapidFix:

```
Room: "req_6456a2f1c3b..."  (requestId)
├── Mechanic socket (joined on job acceptance)
└── User socket (joined when request created)
```

When the mechanic emits `mechanic-location`, the server does:
```javascript
io.to(requestId).emit('mechanic-location', { lat, lng, timestamp })
```

This sends the event only to sockets in that specific room. All other users/mechanics are unaffected.

### 12.3 Reconnection Handling

Socket.IO automatically handles reconnection with exponential backoff. If the mechanic's phone loses signal briefly:
- Socket.IO client attempts reconnection every 1s, 2s, 4s, 8s...
- Server emits `mechanic-disconnected` to the user after 30 seconds without reconnection
- User sees "Mechanic may have lost signal" banner
- When mechanic reconnects, they rejoin the room and location updates resume

---

## 13. Trust Score Algorithm

### 13.1 Score Components

The trust score is calculated as a weighted average of three performance dimensions:

| Component | Weight | Metric | Range |
|-----------|--------|--------|-------|
| User Rating | 60% | Star rating (1–5) given by user after service | 0–5 |
| Response Speed | 20% | Time from notification to job acceptance (minutes) | 0–5 (derived) |
| Completion Rate | 20% | Percentage of accepted jobs completed vs abandoned | 0–5 (derived) |

### 13.2 Score Derivation

**User Rating Score (0–5):**
Direct — the star rating given by the user.

**Response Speed Score (0–5):**
```
responseTimeMinutes → responsSpeedScore
0–5 min   → 5.0  (Excellent)
5–10 min  → 4.0  (Good)
10–20 min → 3.0  (Average)
20–30 min → 2.0  (Slow)
30+ min   → 1.0  (Very Slow)
No response → 0.0
```

**Completion Rate Score (0–5):**
```
completionRateScore = (completedJobs / acceptedJobs) × 5
```

### 13.3 Composite Score Formula

```
trustScore = (userRatingScore × 0.60) + (responseSpeedScore × 0.20) + (completionRateScore × 0.20)
```

### 13.4 Rolling Average

The displayed trust score is the **rolling average** of all TrustScore records for a mechanic:

```javascript
const computeTrustScore = async (mechanicId) => {
  const records = await TrustScore.find({ mechanicId });
  if (records.length === 0) return 0;
  const totalScore = records.reduce((sum, r) => sum + r.computedScore, 0);
  return Math.round((totalScore / records.length) * 100) / 100; // 2 decimal places
};
```

This rolling average ensures that a mechanic's score reflects their entire history — a single bad job on an otherwise excellent record does not destroy the score, and a single good job cannot mask a pattern of poor performance.

---

## 14. Offline Architecture (PWA)

### 14.1 Service Worker

A Service Worker is a JavaScript file that runs in a separate browser thread (not blocking the UI) and acts as a programmable network proxy. It intercepts all fetch requests made by the app and can serve responses from cache instead of the network.

RapidFix uses `vite-plugin-pwa` to auto-generate a Service Worker with Workbox. The caching strategy:

| Resource Type | Strategy | Description |
|---------------|----------|-------------|
| App Shell (HTML, CSS, JS) | Cache First | Load from cache instantly; update in background |
| Google Maps tiles | Stale While Revalidate | Serve cached map, update in background |
| API responses | Network First | Try network; fall back to cache if offline |
| Firebase SDK | Cache First | Static library — never changes |

### 14.2 IndexedDB Cache

When the app is online and fetches nearby mechanics, the response is stored in IndexedDB:

```javascript
const db = await openDB('rapidfix-offline', 1, {
  upgrade(db) {
    db.createObjectStore('nearby-mechanics', { keyPath: 'id' });
    db.createObjectStore('meta');
  }
});

// Store mechanics after API call
await db.put('meta', new Date().toISOString(), 'lastFetched');
mechanics.forEach(m => db.put('nearby-mechanics', m));

// Load from cache when offline
const cachedMechanics = await db.getAll('nearby-mechanics');
```

### 14.3 Offline User Experience

When the app detects no internet (`navigator.onLine === false`):
1. A banner displays: "You are offline. Showing last known mechanics near you."
2. The map loads the cached mechanic list from IndexedDB
3. The "Request Help" button is disabled (requires internet to submit)
4. The SOS button remains fully active — it uses `window.location.href = 'sms:100?body=...'`
5. Emergency contacts (Police: 100, Ambulance: 108, NH Helpline: 1033) are shown with one-tap call buttons

### 14.4 PWA Installation

When accessed on Chrome or Edge, the browser shows an "Add to Home Screen" prompt. Installing the PWA:
- Creates an app icon on the home screen/desktop
- Opens the app in standalone mode (no browser chrome, feels like a native app)
- Allows push notifications to be received even when the browser is closed

---

## 15. Security Architecture

### 15.1 Authentication & Authorization

| Layer | Mechanism |
|-------|-----------|
| Identity Verification | Firebase Phone OTP |
| API Authentication | JWT (RS256 signing, 7-day expiry) |
| Route Protection | authMiddleware (verifies JWT on every request) |
| Role Authorization | roleMiddleware (user/mechanic/admin access control) |
| Token Storage | localStorage (XSS risk mitigated by Content Security Policy header via Helmet) |

### 15.2 Data Security

| Risk | Mitigation |
|------|-----------|
| Hardcoded credentials | All secrets in `.env`, excluded from Git by `.gitignore` |
| MongoDB injection | Mongoose schema validation + parameterized queries (Mongoose ORM, not raw string concatenation) |
| File upload abuse | Multer: images only (MIME check), max 5MB per file, filename sanitization |
| Plaintext passwords | bcryptjs (for any future password features), cost factor 12 |
| Sensitive document URLs | Firebase Storage rules: only authenticated users with matching UID can access their own documents |

### 15.3 Transport Security

| Measure | Implementation |
|---------|---------------|
| HTTPS enforcement | Cloud Run provides Google-managed SSL certificate; `Strict-Transport-Security` header via Helmet |
| CORS | Configured to allow only the Firebase Hosting domain in production |
| API rate limiting | `express-rate-limit` — 100 requests per 15 minutes per IP on auth routes |
| Request size limit | `express.json({ limit: '10kb' })` — prevents large payload attacks |

### 15.4 Production Security Checklist
- [ ] Rotate MongoDB Atlas password before production deployment
- [ ] Regenerate MSG91 Auth Key before production deployment
- [ ] Restrict MongoDB Atlas Network Access to Cloud Run NAT Gateway IP in production
- [ ] Set `NODE_ENV=production` in Cloud Run environment variables
- [ ] Enable Firebase App Check to prevent API abuse from unauthorized clients
- [ ] Review Firebase Storage security rules before going live

---

## 16. UI/UX Design Principles

### 16.1 Design Philosophy

RapidFix is used in stressful emergency situations — a driver stranded on a highway, possibly at night, possibly in poor weather. The UI must prioritize:

1. **Speed over Beauty:** Critical actions (Request Help, SOS) must be reachable in 2 taps or less from any screen.
2. **Readability:** Large fonts, high contrast text — readable in direct sunlight on a phone screen.
3. **Clarity:** Status indicators must be immediately understandable — colour-coded (green = good, red = alert), with icons, not just text.
4. **Trust Signalling:** Mechanic trust scores, verified badges, and document status must be visually prominent — this is the platform's core value proposition.

### 16.2 Design Tokens

```css
:root {
  /* Primary Brand Colors */
  --color-primary: #2563EB;          /* Blue — trust, reliability */
  --color-primary-dark: #1D4ED8;
  --color-accent: #F59E0B;           /* Amber — warning, action items */
  --color-success: #10B981;          /* Green — verified, active, connected */
  --color-danger: #EF4444;           /* Red — SOS, error, offline */
  --color-neutral-900: #111827;      /* Near-black for body text */
  --color-neutral-100: #F3F4F6;      /* Light background */

  /* Typography */
  --font-family: 'Inter', sans-serif;
  --font-size-base: 16px;            /* Minimum for readability */
  --font-size-lg: 20px;
  --font-size-xl: 24px;

  /* Spacing */
  --spacing-base: 16px;
  --border-radius: 12px;             /* Rounded cards, modern feel */
}
```

### 16.3 Key UI Components

- **MechanicCard:** Displays mechanic photo, name, specialization, trust score stars, distance, ETA, and a "Request" button. Cards are sorted by trust score × distance weight.
- **TrustScoreBadge:** Star rating display with numerical score. Color-coded: ≥4.0 green, 2.5–3.9 yellow, <2.5 red.
- **LiveTrackingMap:** Full-screen Google Map with animated mechanic marker, user location pin, and route polyline.
- **SOSButton:** Large red button, always visible in the bottom navigation. Triggers native SMS immediately on single tap — no confirmation dialog (speed is critical).
- **StatusTimeline:** Visual timeline showing all job status transitions with timestamps.

---

## 17. Implementation Plan

### Sprint 1 — Foundation & Setup (Week 1: 11–17 Aug)
**Goal:** Working backend connected to cloud services

| Day | Tasks |
|-----|-------|
| Day 1 | MongoDB Atlas cluster, MSG91 account setup |
| Day 2 | Vite+React init, frontend dependencies, .env, Git |
| Day 3 | Express server, Mongoose connection, health check ✅ |
| Day 4 | Firebase project, Admin SDK, JWT middleware |
| Day 5 | MongoDB models (User, Mechanic, ServiceRequest, TrustScore) |

### Sprint 2 — Authentication & APIs (Week 2–3: 18 Aug – 1 Sep)
**Goal:** All REST API endpoints built and tested

| Week | Focus |
|------|-------|
| Week 2 | Auth routes, Mechanic registration API, Nearby search API |
| Week 3 | Service Request APIs, Trust Score system, Admin routes, MSG91 SMS integration |

### Sprint 3 — React UI (Week 4–5: 2–14 Sep)
**Goal:** All UI pages built and connected to APIs

| Week | Focus |
|------|-------|
| Week 4 | React Router, design system, Firebase Auth UI, Login page, Axios service layer |
| Week 5 | User Dashboard, Request form, Mechanic Dashboard, Admin Panel, Mechanic Profile |

### Sprint 4 — Maps & Real-Time Tracking (Week 6–7: 17 Sep – 1 Oct)
**Goal:** Live mechanic tracking working end-to-end

| Week | Focus |
|------|-------|
| Week 6 | Google Maps integration, mechanic markers, Socket.IO client setup |
| Week 7 | Real-time location backend, tracking frontend, job assignment flow, rating UI |

### Sprint 5 — PWA & Notifications (Week 8–9: 2–16 Oct)
**Goal:** App works offline, push notifications delivered

| Week | Focus |
|------|-------|
| Week 8 | vite-plugin-pwa, Service Worker, IndexedDB cache, SOS button |
| Week 9 | FCM backend, FCM frontend, notification testing, PWA audit |

### Sprint 6 — Testing & Deployment (Week 10–11: 17–31 Oct)
**Goal:** Deployed on GCP, tested, documented

| Week | Focus |
|------|-------|
| Week 10 | Unit tests, API testing, cross-browser testing, security review |
| Week 11 | Docker, Cloud Run deployment, Firebase Hosting deployment, production testing |
| Buffer | Final documentation, guide presentation, submission |

---

## 18. Testing Strategy

### 18.1 Unit Testing (Jest)
- Trust score calculation function (`trustScoreService.js`)
- JWT generation and verification (`authMiddleware.js`)
- Geospatial distance calculation utility
- Input validation functions

### 18.2 Integration Testing (Postman)
- Complete Postman collection with all 30+ API endpoints
- Test cases for: happy path, missing fields, unauthorized access, expired JWT, invalid ObjectId
- Postman collection exported to `postman_collection.json` in project root

### 18.3 End-to-End Testing (Manual)
Complete user journey tested across all three user roles:

**User Journey:**
Register → Login → Raise Request → View Mechanics → Track Mechanic → Rate → View History

**Mechanic Journey:**
Register → Wait for Approval → Go Active → Receive Job Alert → Accept → Navigate → Complete

**Admin Journey:**
Login → Review Pending Mechanics → Approve → View Analytics → Monitor Active Requests

### 18.4 PWA Testing (Chrome DevTools)
- Lighthouse PWA audit (target: >90 score)
- Service Worker registration verification
- Offline mode simulation (Network tab → Offline)
- IndexedDB cache inspection (Application tab → Storage → IndexedDB)

### 18.5 Performance Testing (Lighthouse)
- Performance score target: >80
- Largest Contentful Paint (LCP): <2.5s
- Cumulative Layout Shift (CLS): <0.1
- Time to Interactive (TTI): <3.5s

---

## 19. Deployment Architecture

### 19.1 Backend Deployment (Google Cloud Run)

```dockerfile
# server/Dockerfile
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["node", "server.js"]
```

**Cloud Run Configuration:**
- Region: `asia-south1` (Mumbai — same as MongoDB Atlas for lowest latency)
- Min instances: 0 (scales to zero when no traffic — cost-free for academic use)
- Max instances: 10 (auto-scales on demand)
- Memory: 512MB
- CPU: 1 vCPU
- Environment variables: Set via Cloud Run console (same as .env variables)

**Deployment Command:**
```bash
gcloud run deploy rapidfix-api \
  --image gcr.io/PROJECT_ID/rapidfix-api \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars MONGODB_URI=...,JWT_SECRET=...,NODE_ENV=production
```

### 19.2 Frontend Deployment (Firebase Hosting)

```bash
# Build React app
cd client && npm run build

# Deploy to Firebase Hosting
firebase deploy --only hosting
```

**Firebase Hosting Configuration (`firebase.json`):**
```json
{
  "hosting": {
    "public": "client/dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [{ "source": "**", "destination": "/index.html" }],
    "headers": [{
      "source": "**/*.@(js|css)",
      "headers": [{ "key": "Cache-Control", "value": "max-age=31536000" }]
    }]
  }
}
```

The `rewrites` rule sends all requests to `index.html` — required for React Router's client-side routing to work correctly.

### 19.3 Environment Variables in Production

All `.env` values are set as environment variables in Cloud Run's console. They are encrypted at rest by Google Cloud's Secret Manager integration. No `.env` file is included in the Docker image.

---

## 20. Future Enhancements

| Enhancement | Description | Priority |
|-------------|-------------|----------|
| Native Mobile App | React Native version for Android/iOS with better GPS accuracy and background location tracking | High |
| In-App Chat | Real-time text chat between user and mechanic during active job | High |
| Fare Estimation | ML model to predict fair price based on issue type, mechanic's historical fares, and location | Medium |
| Subscription Plans | Monthly subscription for mechanics (₹99/month) to unlock premium job alerts and priority listing | Medium |
| Insurance Integration | Partner with motor insurers to integrate RapidFix as a preferred roadside assistance provider | Medium |
| Mechanic Skill Assessment | Gamified skill verification tests to certify mechanics in specific repair categories | Low |
| Fleet API | API for businesses to integrate RapidFix assistance into their fleet management systems | Low |
| Hindi / Kannada Localization | UI in regional languages for mechanics with limited English literacy | High |
| Voice Interface | Voice-based interaction for raising SOS requests hands-free while driving | Low |
| Payment Integration | In-app payment via UPI/Razorpay for cashless fare settlement | High |

---

## 21. Constraints and Limitations

| Constraint | Detail | Mitigation |
|-----------|--------|-----------|
| MongoDB M0 Storage Limit | 512MB — sufficient for academic phase but limits to ~50,000 service requests | Upgrade to M2+ before commercial launch |
| MSG91 KYC Requirement | Sending SMS to non-whitelisted numbers requires KYC completion | Complete KYC before user testing begins |
| Google Maps API Free Tier | $200/month credit (~28,000 map loads or ~40,000 geocoding calls) | Monitor usage; implement caching for distance calculations |
| iOS PWA Limitations | Safari on iOS has limited Service Worker support — push notifications not available | Document as known limitation; prioritize Chrome Android |
| Cloud Run Cold Start | 0-instance scaling means first request after inactivity takes ~2–3 seconds | Set min-instances to 1 if budget allows |
| Node.js v18+ DNS Issue | SRV DNS lookup (`mongodb+srv://`) fails on some Windows environments | Resolved by switching to standard connection string |
| Geolocation API Permission | Users must grant location permission — browser prompt can be dismissed | Fallback: manual address entry if permission denied |
| Firebase Storage Blaze Plan | Firebase Storage requires pay-as-you-go Blaze plan (billing card needed). Not activated during development phase. | Local Multer storage used during development; Firebase Storage added at deployment (Day 52) |
| Single Developer | Only one team member is writing code — risk of bottleneck | Risk mitigated by detailed daily task plan and systematic commits |

---

## 22. Development Environment

| Tool/Software | Version | Purpose |
|---------------|---------|---------|
| Windows 11 | Latest | Development OS |
| Node.js | 24.13.1 LTS | JavaScript runtime |
| npm | 11.8.0 | Package manager |
| VS Code | Latest | Primary code editor |
| Git | Latest | Version control |
| GitHub | — | Remote repository (SVM3116/rapidfix) |
| Postman | Latest | API testing |
| MongoDB Compass | Latest | Local database inspection |
| Chrome DevTools | Built-in | Debugging, PWA testing, Lighthouse |
| Google Cloud CLI | Latest | Cloud Run deployment |
| Firebase CLI | Latest | Firebase Hosting deployment |
| Docker Desktop | Latest | Backend containerization |

---

## 23. Complete File Structure

```
rapidfix/                              # Project root
├── client/                            # React PWA Frontend
│   ├── public/
│   │   ├── favicon.ico
│   │   ├── manifest.webmanifest       # PWA manifest
│   │   └── icons/                     # PWA app icons (72x72 to 512x512)
│   ├── src/
│   │   ├── assets/                    # Static images, logos
│   │   ├── components/                # Reusable UI components
│   │   │   ├── Button.jsx
│   │   │   ├── Card.jsx
│   │   │   ├── LoadingSpinner.jsx
│   │   │   ├── MapView.jsx            # Google Maps wrapper
│   │   │   ├── MechanicCard.jsx       # Mechanic listing card
│   │   │   ├── TrustScoreBadge.jsx    # Star rating display
│   │   │   ├── StatusBadge.jsx        # Job status indicator
│   │   │   ├── SOSButton.jsx          # Emergency SOS (offline capable)
│   │   │   ├── StatusTimeline.jsx     # Job status history
│   │   │   └── OfflineBanner.jsx      # "You are offline" notification
│   │   ├── pages/                     # Page-level route components
│   │   │   ├── Login.jsx              # Phone OTP authentication
│   │   │   ├── UserDashboard.jsx      # User home screen
│   │   │   ├── RequestForm.jsx        # Raise new service request
│   │   │   ├── RequestTracking.jsx    # Live mechanic tracking
│   │   │   ├── MechanicDashboard.jsx  # Mechanic home screen
│   │   │   ├── MechanicRegister.jsx   # Mechanic onboarding + document upload
│   │   │   ├── MechanicProfile.jsx    # Public mechanic profile
│   │   │   └── AdminPanel.jsx         # Admin verification + analytics
│   │   ├── services/                  # API and third-party integrations
│   │   │   ├── api.js                 # Axios instance + interceptors
│   │   │   ├── socket.js              # Socket.IO client singleton
│   │   │   ├── firebase.js            # Firebase SDK initialization
│   │   │   └── offline.js             # IndexedDB helpers (idb wrapper)
│   │   ├── hooks/                     # Custom React hooks
│   │   │   ├── useGeolocation.js      # GPS location with permission handling
│   │   │   ├── useSocket.js           # Socket.IO connection management
│   │   │   └── useOfflineStatus.js    # navigator.onLine monitoring
│   │   ├── context/                   # React Context providers
│   │   │   ├── AuthContext.jsx        # User auth state (JWT, profile)
│   │   │   └── LocationContext.jsx    # User GPS coordinates
│   │   ├── utils/                     # Utility functions
│   │   │   ├── distanceCalc.js        # Haversine distance formula
│   │   │   └── formatters.js          # Date, currency, distance formatters
│   │   ├── App.jsx                    # Root component + React Router
│   │   ├── main.jsx                   # Entry point
│   │   └── index.css                  # Global styles + CSS variables
│   ├── vite.config.js                 # Vite + PWA plugin configuration
│   └── package.json
│
├── server/                            # Node.js Backend (Express)
│   ├── config/
│   │   ├── db.js                      # MongoDB Atlas connection ✅
│   │   └── firebase-admin.js          # Firebase Admin SDK initialization
│   ├── controllers/
│   │   ├── authController.js          # OTP verification, JWT issuance
│   │   ├── mechanicController.js      # Mechanic CRUD, nearby search
│   │   ├── requestController.js       # Service request lifecycle
│   │   └── adminController.js         # Verification, analytics
│   ├── middleware/
│   │   ├── authMiddleware.js          # JWT verification
│   │   ├── roleMiddleware.js          # Role-based access control
│   │   ├── uploadMiddleware.js        # Multer configuration
│   │   └── errorHandler.js            # Global error handler
│   ├── models/
│   │   ├── User.js                    # User schema
│   │   ├── Mechanic.js                # Mechanic schema (with 2dsphere index)
│   │   ├── ServiceRequest.js          # Request schema with status lifecycle
│   │   └── TrustScore.js              # Trust score record schema
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── mechanicRoutes.js
│   │   ├── requestRoutes.js
│   │   └── adminRoutes.js
│   ├── services/
│   │   ├── smsService.js              # MSG91 SMS integration
│   │   ├── notificationService.js     # Firebase FCM push notifications
│   │   └── trustScoreService.js       # Trust score calculation
│   ├── socket/
│   │   └── socketHandlers.js          # Socket.IO event handlers
│   ├── server.js                      # Express app entry point ✅
│   └── package.json                   ✅
│
├── .env                               # Real credentials (NOT in Git)
├── .env.example                       # Template with placeholders ✅
├── .gitignore                         # Git exclusion rules ✅
├── SESSION_NOTES.md                   # Development history log ✅
├── PROJECT_REPORT.md                  # This file ✅
├── TASK_SHEET.md                      # Day-wise task tracker ✅
├── RapidFix_Project_Diary.docx        # Official project diary
├── RapidFix_Phase2_Implementation_Plan.docx
├── RapidFix_Phase1_Report.docx
└── Gudelines forPhase1&II.pdf
```

---

## 24. Success Criteria

The project is considered successfully implemented when all of the following are verified in the live deployed system:

### Core Functionality
- [ ] User registers and logs in using phone OTP in under 60 seconds
- [ ] Mechanic registers, uploads documents, and is approved by admin
- [ ] User raises a service request and sees nearby verified mechanics on Google Map
- [ ] Mechanic receives SMS alert within 10 seconds of request creation
- [ ] Mechanic receives push notification (if app is installed)
- [ ] Mechanic accepts job and user sees mechanic marker on live map, updating in real time
- [ ] ETA recalculates on each mechanic location update
- [ ] Job status updates propagate to user's screen in real time via Socket.IO
- [ ] Job completes, user rates mechanic (1–5 stars + review), trust score updates correctly
- [ ] Trust score calculation matches expected output for given inputs

### PWA & Offline
- [ ] App loads instantly from Service Worker cache without internet
- [ ] Cached mechanic list is visible when offline
- [ ] SOS button opens native SMS with GPS coordinates when offline
- [ ] PWA install prompt appears on Chrome Android
- [ ] Lighthouse PWA audit score ≥ 90

### Admin
- [ ] Admin can see list of pending mechanic verifications
- [ ] Admin approves mechanic — mechanic immediately appears in search results
- [ ] Admin rejects mechanic — mechanic receives rejection notification

### Deployment
- [ ] Backend health check returns 200 at the Cloud Run URL
- [ ] Frontend loads correctly from Firebase Hosting URL
- [ ] All API calls from Firebase Hosting frontend reach Cloud Run backend
- [ ] MongoDB Atlas connects from Cloud Run without IP restriction errors
- [ ] Socket.IO WebSocket connection established between deployed frontend and backend

---

## 25. References

### Official Documentation
1. React Documentation — https://react.dev/
2. Vite Documentation — https://vitejs.dev/guide/
3. Express.js Documentation — https://expressjs.com/
4. Mongoose Documentation — https://mongoosejs.com/docs/
5. Socket.IO Documentation — https://socket.io/docs/v4/
6. MongoDB Atlas Documentation — https://www.mongodb.com/docs/atlas/
7. Firebase Documentation — https://firebase.google.com/docs
8. Firebase Authentication — https://firebase.google.com/docs/auth
9. Firebase Cloud Messaging — https://firebase.google.com/docs/cloud-messaging
10. Firebase Storage — https://firebase.google.com/docs/storage
11. Google Maps JavaScript API — https://developers.google.com/maps/documentation/javascript
12. Google Cloud Run Documentation — https://cloud.google.com/run/docs
13. MSG91 API Documentation — https://docs.msg91.com/
14. idb Library — https://github.com/jakearchibald/idb
15. vite-plugin-pwa — https://vite-pwa-org.netlify.app/
16. Helmet.js — https://helmetjs.github.io/
17. jsonwebtoken — https://github.com/auth0/node-jsonwebtoken

### Research Papers
18. "Real-time Vehicle Tracking using GPS and GSM" — IEEE Transactions on Intelligent Transportation Systems, 2022
19. "Trust and Reputation Systems in Peer-to-Peer Networks" — ACM Computing Surveys, 2021
20. "Progressive Web Apps for Developing Markets" — Google Web.dev Engineering Blog, 2023
21. "OTP-based Authentication for Low-literacy Users in India" — UIDAI Research Publication, 2022

### Standards and Guidelines
22. VTU Major Project Phase-II Guidelines (BCB685) — Guideline document, 2025–26
23. Web Content Accessibility Guidelines (WCAG) 2.1 — W3C Recommendation
24. OWASP Top 10 Security Risks 2023 — Open Web Application Security Project
25. Google Lighthouse Scoring Methodology — https://developer.chrome.com/docs/lighthouse

---

*Report generated: 12 August 2026*
*Last updated: 12 August 2026*
*Implementation Status: Day 3 of 61 Complete — Backend connected to MongoDB Atlas*
*Next milestone: Firebase Setup + JWT Middleware (Day 4)*
