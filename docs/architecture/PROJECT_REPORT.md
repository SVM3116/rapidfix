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

The system is built as a Progressive Web App (PWA) using a React frontend and a Node.js/Express backend, with MongoDB Atlas as the cloud database. It integrates Google Maps for real-time GPS tracking, Firebase for phone OTP authentication and push notifications, Socket.IO for real-time in-app communication, Firebase Cloud Messaging (FCM) for mechanic push alerts, and native device SMS/telephony for emergency distress dispatch.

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

5. **Multi-Channel Mechanic Notification:** Alert nearby mechanics about new service requests through Web Push Notifications (Firebase Cloud Messaging) and real-time Socket.IO alerts. (MSG91 carrier SMS integration was considered during initial planning but was subsequently removed from project scope due to the additional paid-service and payment costs.)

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

3. **Mechanic Discovery:** The backend performs a MongoDB geospatial query to find all verified, active mechanics within a 5km radius. Eligible nearby mechanics are notified via Firebase Cloud Messaging push notifications and Socket.IO real-time alerts. The user sees a list of nearby mechanics sorted by trust score and distance on a Google Map.

4. **Real-Time Tracking:** Once a mechanic accepts the job, a Socket.IO room is created for the user-mechanic pair. The mechanic's device emits GPS coordinates every 5 seconds. The user sees a moving marker on the map with a recalculating ETA.

5. **Service Completion & Rating:** After the mechanic marks the job complete, the user is prompted to rate the mechanic (1–5 stars) and optionally write a review. This rating immediately updates the mechanic's trust score.

6. **Offline Usage:** If the user loses internet, the app loads from the Service Worker cache. The last fetched list of nearby mechanics is available from IndexedDB. The SOS button remains fully functional via native SMS.

### 6.3 Mechanic Side

The mechanic is a professional roadside mechanic who registers on the platform to receive job leads:

1. **Registration:** The mechanic submits their name, phone number, specialization categories (e.g., puncture, engine, electrical, towing), supported vehicle types (2-wheeler, 4-wheeler, truck), and uploads verification documents (Aadhaar image, driving licence image) via the platform.

2. **Admin Verification:** The mechanic account is created with `verificationStatus: pending`. The mechanic does not appear in any user searches until an admin approves their documents.

3. **Going Active:** Once approved, the mechanic can toggle their status to "Active" on their dashboard. When active, their GPS location is shared with the backend (updated every 5 seconds) and they become discoverable in proximity searches.

4. **Receiving Jobs:** When a user raises a request near them, the mechanic receives a real-time Socket.IO job alert and an FCM push notification on their registered device. They see the user's location, issue type, and description.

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
│  │ React 19 UI  │  │ Google Maps  │  │ Firebase SDK  │  │ Workbox   │  │
│  │ (Vite + PWA) │  │ JavaScript   │  │ Auth + FCM    │  │ Service   │  │
│  │ Tailwind CSS4│  │ Places API   │  │ Web Push      │  │ Worker    │  │
│  └──────────────┘  └──────────────┘  └───────────────┘  └───────────┘  │
│                                                                          │
│  Service Worker (52 Precache Assets) Axios (HTTP)   Socket.IO Client     │
└────────────────────────┬──────────────────────────────┬─────────────────┘
                         │ HTTPS REST API               │ WebSocket (WSS)
                         │                              │
┌────────────────────────▼──────────────────────────────▼─────────────────┐
│                     BACKEND LAYER (Google Cloud Run)                      │
│                                                                          │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │                     Express.js Application                       │    │
│  │                                                                  │    │
│  │  ┌─────────┐ ┌───────────┐ ┌───────────┐ ┌─────────┐ ┌───────────┐ │
│  │  │  Auth   │ │ Mechanics │ │ Requests  │ │  Admin  │ │ Emergency │ │
│  │  │ Routes  │ │  Routes   │ │  Routes   │ │ Routes  │ │  Routes   │ │
│  │  └────┬────┘ └─────┬─────┘ └─────┬─────┘ └────┬────┘ └─────┬─────┘ │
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
│  │                  Socket.IO Gateway                               │   │
│  │  Rooms: request_<id>, mechanic_<id>, user_<id>                   │   │
│  │  Events: mechanic_location_update, customer_location_stream,     │   │
│  │          request_status_updated, new_service_request,            │   │
│  │          job_assigned                                            │   │
│  └──────────────────────────────────────────────────────────────────┘   │
└───────────────┬────────────────────────────────┬────────────────────────┘
                │                                │
    ┌───────────▼──────────┐         ┌───────────▼──────────┐
    │   MongoDB Atlas      │         │   Firebase Services  │
    │   (Mumbai Region)    │         │                      │
    │                      │         │  Firebase Auth (OTP) │
    │  Collections (5):    │         │  Firebase FCM (Push) │
    │  - users             │         │  Firebase Storage    │
    │  - mechanics         │         │                      │
    │  - servicerequests   │         └──────────────────────┘
    │  - trustscores       │         ┌──────────────────────┐
    │  - emergencycontacts │         │  Case D Media Proxy  │
    │                      │         │  (/uploads/* stream) │
    │  Indexes:            │         └──────────────────────┘
    │  - location(2dsphere)│
    │  - phone (unique)    │
    │  - isActive, priority│
    └──────────────────────┘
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
Mechanic Client                         Socket.IO Server                          Customer Client
      │                                         │                                         │
      │ 1. emit('join_request_room',            │                                         │
      │         { requestId })                  │                                         │
      │────────────────────────────────────────►│                                         │
      │                                         │ socket.join(`request_${requestId}`)     │
      │                                         │                                         │
      │                                         │ 2. emit('join_request_room',            │
      │                                         │         { requestId })                  │
      │                                         │◄────────────────────────────────────────│
      │                                         │ socket.join(`request_${requestId}`)     │
      │                                         │                                         │
      │ [Throttled ~3-5s GPS stream]            │                                         │
      │ 3. emit('mechanic_location_update',     │                                         │
      │         { requestId, lat, lng, ... })   │                                         │
      │────────────────────────────────────────►│                                         │
      │                                         │ [Validate GPS coordinates]              │
      │                                         │ [Persist GeoJSON to MongoDB]            │
      │                                         │                                         │
      │                                         │ 4. io.to(`request_${requestId}`).emit(  │
      │                                         │      'customer_location_stream',        │
      │                                         │      locationPayload)                   │
      │                                         │────────────────────────────────────────►│
      │                                         │                                         │ 5. Updates marker
      │                                         │                                         │    on Google Map;
      │                                         │                                         │    recalculates ETA
```

### 7.4 Real-Time Bidirectional Event Architecture (Socket.IO)

RapidFix utilizes a low-latency WebSocket / Socket.IO event architecture for bidirectional synchronization between users and mechanics during active breakdown requests:

- **Isolated Room Scoping:** Sockets dynamically join rooms `request_<requestId>` (for active request tracking), `mechanic_<mechanicId>` (for direct mechanic dispatch alerts), and `user_<userId>` to prevent cross-tenant telemetry leaks.
- **Core Real-Time Events:**
  - `join_request_room` / `leave_request_room`: Authenticated client-to-server room join/leave requests scoped to the active service request.
  - `mechanic_location_update`: Client-to-server high-frequency GPS coordinate emissions from the on-duty mechanic.
  - `customer_location_stream`: Server-to-room real-time telemetry broadcast to the customer tracking view (with `mechanic_location_update` compatibility alias).
  - `request_status_updated`: Server-to-room state transition broadcast (`accepted`, `en_route`, `arrived`, `in_progress`, `payment_pending`, `completed`, `cancelled`).
  - `new_service_request` / `job_assigned`: Targeted dispatch alert emitted to nearby eligible mechanics in `mechanic_<mechanicId>`.
- **Resilience & Fallback:** Transport automatically negotiates WebSocket with seamless fallback to HTTP Long-Polling (`polling`) where proxy or corporate firewall restrictions apply.

---

## 8. Technology Stack and Justification

### 8.1 Frontend Technologies

#### React 19 (via Vite 8)
React is a component-based UI library maintained by Meta. Version 19 (`react: ^19.2.8`) provides improved rendering performance, native action hooks, and optimized asset handling. Vite (`vite: ^8.2.0`) is used as the build tool, compiling development modules via native ES modules and producing production bundles with Rollup tree-shaking and PWA asset precaching.

**Why React over alternatives:** Vue.js and Angular are comparable alternatives. React was chosen because: (1) it has the largest ecosystem and community for third-party integrations like Google Maps and Firebase, (2) the team has prior exposure to React from Phase-I, and (3) the component model fits the multi-dashboard architecture of RapidFix.

#### react-router-dom v7
Handles client-side routing across customer, mechanic, and admin workflows. Version 7 (`react-router-dom: ^7.18.2`) provides declarative route configurations, nested role layouts, and the `useNavigate` / `useLocation` hooks powering protected route enforcement (`ProtectedRoute.jsx`).

#### Tailwind CSS v4
Utility-first styling framework (`@tailwindcss/vite: ^4.3.3`) featuring an engine integrated directly with Vite. Enables consistent semantic token design (`--primary: #0F172A`, `--canvas: #F8FAFC`, `--border: #E2E8F0`, etc.) and fully responsive multi-breakpoint layout styling.

#### axios
HTTP client for making API requests from React to the Express backend. Chosen over the native fetch API because axios provides: (1) automatic JSON serialization/deserialization, (2) request and response interceptors for attaching JWT tokens and handling 401 errors globally, (3) better error handling with descriptive error objects, and (4) request cancellation (used when a user navigates away during a pending request).

#### socket.io-client v4
The browser-side counterpart to the Socket.IO server. Establishes a persistent bidirectional WebSocket connection to the backend for real-time mechanic location updates and job status events. Falls back to HTTP long-polling if WebSockets are not supported by the network/proxy.

#### idb v8
A clean, Promise-based wrapper around the browser's IndexedDB API. IndexedDB is a low-level transactional database built into all modern browsers, capable of storing structured JavaScript objects offline. `idb` eliminates the verbose callback-based native IndexedDB API, replacing it with async/await syntax. Used in RapidFix to cache the nearby mechanic list for offline access.

#### Firebase SDK v11
Provides: (1) Firebase Authentication for phone number OTP login — handles OTP generation, delivery, and verification entirely server-side, making it resistant to common OTP bypass attacks. (2) Firebase Cloud Messaging for web push notifications to mechanics. (3) Firebase Storage for uploading and retrieving mechanic verification documents (Aadhaar, driving licence).

### 8.2 Backend Technologies

#### Node.js 20 Alpine (Production Container — EOL; Upgrade Pending) / Node.js 22 LTS (Local Dev)
JavaScript runtime executing the backend application. The production Docker container runs Node.js 20 on Alpine Linux (`node:20-alpine`) for a lean, non-root execution environment. (Lifecycle note: Node.js 20 reached End-of-Life on 30 April 2026 and is no longer an active LTS release; upgrading the production Cloud Run container base image to a supported LTS version, such as Node.js 22 LTS, is tracked as a pending maintenance task).

#### Express.js v5
Minimalist HTTP framework for Node.js. Express 5 (`express: ^5.2.1`) handles route definitions, middleware chains (CORS, Helmet, rate limiters, upload parsers), and JSON API responses.

#### Mongoose v9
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

#### Firebase Cloud Messaging (FCM)
Provides cross-platform Web Push notifications to verified mechanics via Firebase Admin SDK Messaging. Dispatches high-priority job alerts (`Urgency: high`) with sound and vibration to active mechanics without incurring third-party SMS per-message fees.

#### Google Maps JavaScript API
Provides: (1) Map display with custom markers for mechanics, (2) User location centering, (3) Mechanic route visualization (Directions API), (4) Driving distance and ETA calculation (Distance Matrix API), (5) Reverse geocoding (converting coordinates to readable addresses).

---

## 9. Database Design

### 9.1 Collections Overview

RapidFix uses 5 primary MongoDB collections: `users`, `mechanics`, `servicerequests`, `trustscores`, and `emergencycontacts`.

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
  media: [String],             // Server-controlled URIs: storage://requests/<uuid>.<ext> or legacy /uploads/
  photos: [String],            // Backward-compatibility alias for media references
  vehicleSnapshot: {           // Immutable vehicle details captured at booking time
    make: String,
    model: String,
    year: Number,
    registrationNo: String,
    vehicleCategory: String
  },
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

### 9.6 EmergencyContacts Collection (Statutory Roadside Helplines)

The `emergencycontacts` collection stores authoritative national and state emergency roadside helplines, auto-seeded on first run (NHAI 1033, Police 100/112, Medical Ambulance 108, RapidFix 24x7 Control Room):

```javascript
{
  _id: ObjectId,                    // Auto-generated unique identifier
  name: String,                     // Authority name (required, e.g., 'NHAI Highway Patrol (1033)')
  serviceType: {                    // enum: ['police', 'ambulance', 'highway', 'roadside', 'fire', 'general']
    type: String,
    required: true,
    default: 'general'
  },
  number: String,                   // Telephone number (required, e.g., '1033', '100', '108')
  smsNumber: String,                // SMS distress dispatch number (e.g., '1033', '112')
  description: String,              // Service description (e.g., 'Free National Expressway Towing')
  icon: String,                     // Lucide icon identifier (e.g., 'Phone', 'ShieldAlert', 'AlertTriangle')
  isActive: { type: Boolean, default: true },
  priority: { type: Number, default: 1 }, // Display order (1 = highest priority)
  allowCall: { type: Boolean, default: true }, // Enables native tel: direct dial
  allowSms: { type: Boolean, default: true },  // Enables native sms: distress dispatch
  badgeText: String,                // Display badge (e.g., 'Toll-Free 24x7', 'National Emergency')
  createdAt: Date,
  updatedAt: Date
}
// Compound Index: { isActive: 1, priority: 1 }
```

*(Note: Customer personal emergency contacts are stored as an embedded sub-document array `personalEmergencyContacts` within the `users` collection schema, with up to 2 contacts per customer, managed via `/api/auth/emergency-contacts`.)*

### 9.7 Geospatial Indexing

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
- Route Architecture & Modularization:
  - **Controller Exported Functions:** 52 discrete functions exported across 5 controller modules (`adminController`: 9, `authController`: 20, `emergencyController`: 1, `mechanicController`: 9, `requestController`: 13).
  - **Express Router-Method Registrations:** 60 explicit route registrations across 5 Express route modules (`adminRoutes`: 9, `authRoutes`: 23, `emergencyRoutes`: 1, `mechanicRoutes`: 12, `requestRoutes`: 15).
  - **Unique Route Paths (Method + Path):** 56 distinct HTTP method-and-path combinations across the 5 route modules (accounting for 4 compatibility/middleware overload registrations for `POST /api/auth/verify-otp`, `POST /api/mechanics/register`, and `GET /api/mechanics/nearby`).
  - **Direct Server & Streaming Routes:** 2 system probes mounted directly on the Express application (`GET /api/health`, `GET /api/ready`), plus 1 authenticated media reverse proxy streaming mount (`app.use('/uploads', secureUploadHandler)`).

### 10.2 Authentication & Profile Routes (`/api/auth`) — Selected Endpoints

| Method | Endpoint | Auth | Body | Response | Description |
|--------|----------|------|------|----------|-------------|
| POST | `/api/auth/verify-otp` | None | `{ firebaseToken }` | `{ token, user }` | Verify Firebase token, issue JWT (with `/verify-token` alias) |
| GET | `/api/auth/me` | JWT | — | `{ user }` | Get current user profile |
| POST | `/api/auth/refresh` | JWT | — | `{ token }` | Refresh expired JWT |
| POST | `/api/auth/logout` | JWT | — | `{ message }` | Invalidate FCM token on logout |

*(Note: The Express `authRoutes` module mounts 23 total route registrations [21 unique method+path pairs]. Core session endpoints are detailed above; personal emergency contact CRUD endpoints are detailed in Section 10.7; address, vehicle, dev-token, and admin-login routes are handled within the `authRoutes` router).*

### 10.3 Mechanic Routes (`/api/mechanics`)

| Method | Endpoint | Auth | Body/Query | Description |
|--------|----------|------|-----------|-------------|
| POST | `/api/mechanics/register` | JWT (user) | multipart/form-data | Register as mechanic partner with KYC documents |
| GET | `/api/mechanics/nearby` | JWT | `?lat=&lng=&radius=&skill=` | Query verified active mechanics within search radius |
| GET | `/api/mechanics/route-eta` | JWT | `?originLat=&originLng=&destLat=&destLng=` | Calculate driving distance and ETA |
| PATCH | `/api/mechanics/location` | JWT (mechanic) | `{ lat, lng }` | Update live GPS coordinates of mechanic |
| PATCH | `/api/mechanics/status` | JWT (mechanic) | `{ isActive }` | Toggle on-duty / active availability status |
| PATCH | `/api/mechanics/fcm-token` | JWT (mechanic) | `{ fcmToken }` | Update FCM device token for WebPush alerts |
| GET | `/api/mechanics/dashboard` | JWT (mechanic) | — | Retrieve mechanic's live dashboard stats and active job |
| GET | `/api/mechanics/earnings` | JWT (mechanic) | — | Retrieve 7-day earnings summary and settlement ledger |
| GET | `/api/mechanics/:id` | JWT | — | Get public mechanic workshop profile and trust score |

### 10.4 Service Request Routes (`/api/requests`)

| Method | Endpoint | Auth | Body | Description |
|--------|----------|------|------|-------------|
| POST | `/api/requests/upload-media` | JWT (user, mechanic) | multipart/form-data (`file`, max 5MB) | Authenticated media upload with magic-number validation |
| POST | `/api/requests` | JWT (user) | `{ issueType, description, location }` | Create new roadside assistance request |
| GET | `/api/requests/active` | JWT | — | Fetch current ongoing job for logged-in user or mechanic |
| GET | `/api/requests/user/history` | JWT (user) | `?page=&limit=` | Retrieve paginated request history for customer |
| GET | `/api/requests/mechanic/history` | JWT (mechanic) | `?page=&limit=` | Retrieve paginated job history for mechanic |
| GET | `/api/requests/:id` | JWT | — | Get complete request details, timestamps, and profiles |
| PATCH | `/api/requests/:id/accept` | JWT (mechanic) | — | Mechanic partner atomically claims dispatch |
| POST | `/api/requests/:id/decline` | JWT (mechanic) | — | Mechanic declines dispatch; reassigns to next partner |
| PATCH | `/api/requests/:id/status` | JWT (mechanic, user) | `{ status, note }` | Update request status lifecycle or cancel request |
| PATCH | `/api/requests/:id/confirm-payment` | JWT (user) | `{ paymentMethod }` | Confirm simulated cash/UPI payment for completed job (primary PATCH registration) |
| POST | `/api/requests/:id/confirm-payment` | JWT (user) | `{ paymentMethod }` | Confirm payment route (confirmed dual POST registration invoking `confirmCustomerPayment`) |
| POST | `/api/requests/:id/rate` | JWT (user) | `{ rating, review, tip }` | Submit post-service customer rating and update trust score (primary POST registration) |
| PATCH | `/api/requests/:id/rate` | JWT (user) | `{ rating, review, tip }` | Update rating route (confirmed dual PATCH registration invoking `rateRequest`) |
| POST | `/api/requests/:id/parts` | JWT (mechanic) | `{ partName, price, quantity }` | Add consumable repair part for customer approval |
| PATCH | `/api/requests/:id/parts/:partId/approval` | JWT (user) | `{ approved }` | Customer approves or declines consumable repair part |

### 10.5 Admin Routes (`/api/admin`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/admin/mechanics/pending` | JWT (admin) | List pending mechanic verification applications |
| PATCH | `/api/admin/mechanics/:id/verify` | JWT (admin) | Approve or reject mechanic verification submission |
| GET | `/api/admin/analytics` | JWT (admin) | Retrieve platform operational KPI analytics and metrics |
| GET | `/api/admin/dispatches` | JWT (admin) | Retrieve all platform dispatches and monitor active jobs |
| GET | `/api/admin/mechanics` | JWT (admin) | List all registered mechanics with status/skill filters |
| PATCH | `/api/admin/mechanics/:id/suspend` | JWT (admin) | Toggle suspension status for a mechanic partner |
| GET | `/api/admin/financials` | JWT (admin) | Retrieve platform commission ledger and payout records |
| PATCH | `/api/admin/requests/:id/settlement` | JWT (admin) | Record settlement remittance for a completed job |
| PATCH | `/api/admin/requests/:id/reassign` | JWT (admin) | Administratively reassign a dispatch to another mechanic |

### 10.6 Socket.IO Real-Time Events

| Event Name | Direction | Channel / Room | Description |
|------------|-----------|----------------|-------------|
| `join_request_room` | Client → Server | Global | Authenticated join request for `request_<requestId>` room |
| `leave_request_room` | Client → Server | Global | Leave request tracking room on job close or exit |
| `mechanic_location_update` | Client → Server | Global | Mechanic emits high-frequency GPS telemetry |
| `customer_select_payment_mode` | Client → Server | Global | Customer selects payment mode (Cash or UPI) |
| `customer_location_stream` | Server → Client | `request_<requestId>` | Broadcasts live mechanic GPS coordinates to customer map |
| `mechanic_location_update` | Server → Client | `request_<requestId>` | Real-time coordinate update alias for map markers |
| `request_status_updated` | Server → Client | `request_<requestId>` | Broadcasts job status transitions across all lifecycle states |
| `new_service_request` | Server → Client | `mechanic_<mechanicId>` | High-priority dispatch alert to eligible nearby mechanic |
| `job_assigned` | Server → Client | `mechanic_<mechanicId>` | Direct job assignment notification |
| `dispatch_claimed` | Server → Client | `mechanic_<mechanicId>` | Alerts other mechanics when a dispatch has been claimed |
| `payment_mode_selected` | Server → Client | `request_<requestId>` | Notifies mechanic of customer's selected payment method |
| `payment_confirmed` | Server → Client | `request_<requestId>` | Finalizes invoice and releases mechanic upon payment |
| `part_approval_requested` | Server → Client | `request_<requestId>` | Alerts customer that mechanic added a consumable part |
| `part_approval_resolved` | Server → Client | `request_<requestId>` | Notifies mechanic of customer's part approval decision |
| `dispatch_reassigned_away` | Server → Client | `mechanic_<mechanicId>` | Notifies mechanic if job was administratively reassigned |
| `mechanic:status_updated` | Server → Client | Broadcast | Global online/offline duty status broadcast |
| `mechanic:location_updated` | Server → Client | Broadcast | Global location update for fleet dispatch monitor |

### 10.7 Statutory Emergency & Personal Emergency Contact Routes

#### Statutory Emergency Helplines (`/api/emergency`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/emergency/contacts` | Public / JWT | Retrieve authoritative statutory emergency helplines (NHAI 1033, Police 100/112, Ambulance 108, RapidFix 24x7) |

*(Note: The 1-Tap Emergency SOS trigger is executed entirely on the client side via `EmergencySosModal.jsx`, composing native device `sms:` and `tel:` distress dispatches containing live GPS coordinates, without requiring an `/api/emergency/sos` backend endpoint.)*

#### Personal Emergency Contacts CRUD (`/api/auth/emergency-contacts`)
| Method | Endpoint | Auth | Body | Description |
|--------|----------|------|------|-------------|
| GET | `/api/auth/emergency-contacts` | JWT (user) | — | Retrieve user's saved personal emergency contacts |
| POST | `/api/auth/emergency-contacts` | JWT (user) | `{ name, phone, relationship }` | Add personal emergency contact (max 2) |
| PUT | `/api/auth/emergency-contacts/:contactId` | JWT (user) | `{ name, phone, relationship, isPrimary }` | Update personal emergency contact details |
| PATCH | `/api/auth/emergency-contacts/:contactId/primary` | JWT (user) | — | Designate primary emergency contact |
| DELETE | `/api/auth/emergency-contacts/:contactId` | JWT (user) | — | Remove personal emergency contact |
| PATCH | `/api/auth/emergency-contacts/skip-onboarding` | JWT (user) | — | Skip post-registration emergency contact onboarding prompt |

### 10.8 System Probes & Media Delivery Routes

| Method | Endpoint | Auth | Body/Query | Description |
|--------|----------|------|-----------|-------------|
| GET | `/api/health` | Public | — | Cloud Run liveness probe (`{ status: "ok" }`) |
| GET | `/api/ready` | Public | — | Database connection readiness probe (`{ status: "ok", db: "connected" }`) |
| GET | `/uploads/*` | JWT (Bearer) | — | Case D authenticated reverse-proxy stream for Firebase Storage media |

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
6. Eligible mechanics receive high-priority Web Push notifications via Firebase Cloud Messaging (FCM) and real-time Socket.IO broadcasts
7. Real-time job broadcast dispatched to mechanic dashboard via Socket.IO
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

**Responsibility:** Delivering time-critical job alerts to verified mechanics.

**Push via Firebase Cloud Messaging (FCM) (Implemented):**
```javascript
// server/services/notificationService.js
const message = {
  token: mechanic.fcmToken,
  notification: { title, body },
  data: cleanData,
  webpush: {
    headers: { Urgency: 'high' },
    notification: {
      title,
      body,
      icon: '/icons/pwa-192x192.png',
      badge: '/favicon-32x32.png',
      vibrate: [200, 100, 200],
      requireInteraction: true,
      tag: `dispatch_${requestId}`
    }
  }
};
await messaging.send(message);
```

The platform utilizes Firebase Cloud Messaging (FCM) Web Push notifications and real-time Socket.IO broadcasts for mechanic dispatching, while emergency distress communication relies on native device-initiated SMS.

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
Room: "request_<requestId>" (Active service request telemetry & status lifecycle)
├── Mechanic socket (joined on job acceptance via join_request_room)
└── Customer socket (joined on request creation via join_request_room)

Room: "mechanic_<mechanicId>" (Targeted dispatch and alert notifications)
└── Mechanic socket (joined upon authentication for new_service_request / job_assigned alerts)

Room: "user_<userId>" (Personal user alerts)
└── Customer socket (joined upon authentication for targeted alerts)
```

When the mechanic emits `mechanic_location_update`, the server validates coordinates, rate-limits updates, updates MongoDB, and broadcasts:
```javascript
io.to(`request_${requestId}`).emit('customer_location_stream', {
  requestId,
  mechanicId,
  latitude: lat,
  longitude: lng,
  heading,
  speed,
  timestamp: Date.now()
});
```

This sends the event only to authorized sockets in that specific room. All other users/mechanics are unaffected.

### 12.3 Reconnection Handling

Socket.IO client automatically handles transport reconnection with exponential backoff. If a participant's device loses network connectivity:
- Socket.IO client attempts automatic reconnection (`reconnect_attempt`) with exponential backoff (1s, 2s, 4s, 8s...)
- The frontend tracking interface listens to client connection lifecycle events (`connect`, `disconnect`, `connect_error`) and updates UI indicators
- When network connectivity is restored, the client reconnects, re-emits `join_request_room`, and resumes telemetry synchronization without requiring a full page refresh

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

### 15.3 Transport Security & Media Protection

| Measure | Implementation |
|---------|---------------|
| HTTPS enforcement | Cloud Run provides Google-managed SSL certificate; `Strict-Transport-Security` header via Helmet |
| CORS Policy | Restricted to authorized production origins (`https://rapidfix-efafd.web.app`, `https://rapidfix-efafd.firebaseapp.com`) and local development origins (`http://localhost:8080`) |
| Scoped Rate Limiting | Dedicated `authLimiter` (30 req / 15 min per IP) strictly guarding sensitive authentication routes (`/verify-token`, `/verify-otp`, `/admin-login`). Operational API routes and real-time telemetry remain unthrottled |
| Request size limit | `express.json({ limit: '10kb' })` — prevents payload buffer overflow attacks |
| Storage Media Security | **Case D Authenticated Reverse Proxy**: Uploads are validated via MIME and magic numbers, stored in Google Cloud Storage with private non-public ACLs under `storage://requests/<uuid>.<ext>`, and served exclusively via authenticated `/uploads/*` endpoints with Bearer JWT verification and `X-Content-Type-Options: nosniff` |

### 15.4 Production Security Checklist
- [ ] Rotate MongoDB Atlas password before production deployment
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
| Day 1 | MongoDB Atlas cluster setup & environment init |
| Day 2 | Vite+React init, frontend dependencies, .env, Git |
| Day 3 | Express server, Mongoose connection, health check ✅ |
| Day 4 | Firebase project, Admin SDK, JWT middleware |
| Day 5 | MongoDB models (User, Mechanic, ServiceRequest, TrustScore) |

### Sprint 2 — Authentication & APIs (Week 2–3: 18 Aug – 1 Sep)
**Goal:** All REST API endpoints built and tested

| Week | Focus |
|------|-------|
| Week 2 | Auth routes, Mechanic registration API, Nearby search API |
| Week 3 | Service Request APIs, Trust Score system, Admin routes, notification architecture (FCM & Socket.IO) |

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

## 18. Testing Strategy & Quality Assurance Verification

RapidFix implements a multi-tier automated and production verification framework encompassing an **Authoritative Baseline of 305 Verification Checkpoints** (expanded to **312 Checkpoints** under broader infrastructure tracking) across unit, integration, browser E2E, real-time socket, storage security, and PWA capabilities.

### 18.1 Comprehensive Verification Checkpoints (Reconciliation of 303, 305, 310, and 312 Baselines)

The platform verification baseline reconciles the authoritative Day 55 regression audit against Day 56 quality gates:
- **Authoritative Day 55 Baseline (303 checks):** As established in `DAY55_FINAL_MASTER_REPORT.md` (Section 8: "Test-Count Reconciliation"), exactly 303 discrete automated tests and network security probes were executed across 7 categories.
- **Standalone Live PWA Asset Probes (7 checks):** Direct HTTP status/MIME probes against the production CDN (`https://rapidfix-efafd.web.app`) for `/manifest.webmanifest`, `/sw.js`, `/firebase-messaging-sw.js`, icons, and screenshots. As documented in Day 55 records, these were tracked as static asset validations rather than test code, and partially overlap with assertions in the 37 Production E2E tests (Group I). Including them yields an expanded subtotal of 310 infrastructure checks.
- **Day 56 Build & Static Quality Checks (2 checks):** 1 Vite production compilation check (0 errors) + 1 Oxlint static code analysis check (0 errors, 214 diagnostic warnings).
- **Resulting Checkpoint Accounting:**
  - **Authoritative Verification Baseline:** 303 automated tests/probes + 2 Day 56 build/quality checks = **305 Total Verification Checkpoints**.
  - **Expanded Infrastructure & Asset Accounting:** 303 tests/probes + 7 PWA asset probes + 2 Day 56 build/quality checks = **312 Total Verification Checkpoints**.

| Verification Category | Checkpoints | Tooling & Execution Environment | Description & Provenance |
|-----------------------|-------------|---------------------------------|--------------------------|
| **Backend Automated Tests** | 250 checks | Jest / Supertest against isolated `rapidfix_test_e2e` DB | **Day 55 Evidence:** 250 tests passed across 10 Jest test suites (`server/tests/*.test.js`). *(Note: Day 56 executed a focused backend rerun on 3 suites—`healthCheck.test.js`, `corsSecurity.test.js`, `authMiddleware.test.js`—with 53 passed, 0 failed, 0 skipped).* |
| **Production E2E Tests** | 37 checks | Playwright against live Firebase Hosting frontend | **Day 55 Evidence:** 10 Customer Journey, 9 Mechanic Journey, 10 Admin Journey, 8 Emergency/PWA checks across 9 responsive viewports |
| **Storage Image Display Tests** | 6 checks | Playwright headless browser | **Day 55 Evidence:** Verification of Case D authenticated reverse-proxy image streaming and rendering |
| **Socket.IO Real-Time Tests** | 4 checks | Isolated Socket.IO client against test server | **Day 55 Evidence:** Automated verification of room access control, location dispatch, and disconnect cleanup (`test_socket_isolated.js`) |
| **Engine.IO Polling Handshake Probe** | 1 check | Node.js HTTP probe | **Day 55 Evidence:** Verification of Cloud Run Engine.IO polling handshake returning HTTP 200 OK, session ID (SID), and advertised WebSocket upgrade capability (`upgrades: ['websocket']`). *(Note: Live sustained bidirectional production WebSocket streaming was excluded from production to prevent creating mock bookings).* |
| **Storage Reverse-Proxy Probes**| 4 checks | Axios HTTP client probe | **Day 55 Evidence:** Fail-closed security boundary verification: unauthenticated 401, invalid token 403, valid Bearer token 200, MIME header enforcement |
| **Google Maps CDN Probe** | 1 check | HTTPS network probe | **Day 55 Evidence:** Verification of Google Maps JavaScript API CDN script availability and key parameter handshake |
| **SUBTOTAL: AUTHORITATIVE TESTS & PROBES** | **303 checks** | **7 Core Automated Test & Security Categories** | **Authoritative Day 55 baseline established in DAY55_FINAL_MASTER_REPORT.md Section 8 (100% pass rate across 303 discrete automated tests and network probes)** |
| **Live PWA Asset Probes** | 7 checks | Production HTTPS probe (`web.app`) | **Day 55 Asset Evidence:** CDN status checks for manifest, service workers, icons, screenshots. *(Tracked as static asset validations; partially overlaps with assertions in the 37 E2E tests [Group I]). Subtotal with assets: 310 checks.* |
| **Frontend Production Build Check** | 1 check | Vite Compiler (`npm run build`) | **Day 56 Result:** Production compilation check generating 59 total build output files (40 asset files: 39 JavaScript chunks + 1 CSS stylesheet in `assets/`, plus 19 root static files) and 52 Workbox precache entries (1,426.17 KiB, 0 errors in 4.39s) |
| **Static Code Quality Check** | 1 check | Oxlint AST linter (`npx oxlint client/src`) | **Day 56 Result:** Frontend syntax and ES conformity check reporting 0 errors and 214 warnings across 57 files. *(Note: The Day 55 report recorded 170 warnings across 67 files; the cause of this warning count difference has not been independently established from repository records).* |
| **AUTHORITATIVE TOTAL BASELINE** | **305 checks** | **Authoritative Day 55 Tests/Probes (303) + Day 56 Build & Lint (2)** | **303 Automated Tests & Security Probes Passed (Day 55 baseline) + 2 Build & Quality Checks Verified (Day 56: Vite Build passed with 0 errors; Oxlint passed with 0 errors, 214 diagnostic warnings)** |
| **EXPANDED INFRASTRUCTURE BASELINE** | **312 checks** | **All Categories including Standalone PWA Asset CDN Probes** | **310 Day 55 Checks (303 tests/probes + 7 PWA asset status probes) + 2 Day 56 Build & Quality Checks Verified (Day 56)** |

### 18.2 Focused Day 56 Backend Regression Rerun
To verify core server health, CORS boundary protection, and authentication guards without mutating production databases or repeating all 250 tests, a focused 3-suite rerun was executed on Day 56:
- `tests/healthCheck.test.js`: Process liveness & database readiness probes (14 tests passed)
- `tests/corsSecurity.test.js`: Strict CORS origin whitelist and preflight handling (20 tests passed)
- `tests/authMiddleware.test.js`: JWT signature verification, role RBAC guards, token grace periods (19 tests passed)
- **Result:** **3 suites, 53 passed, 0 failed, 0 skipped** (4.68s runtime).

*(Authoritative Verification Accounting: The 53 rerun tests represent an overlapping subset of the original 250 backend automated tests from Day 55 and must not be counted again toward either the 305 authoritative checkpoint total or the 312 expanded checkpoint total. Adding the 53 rerun tests to the 303 Day 55 tests or the total baseline would constitute double-counting. Furthermore, because Oxlint reported 214 diagnostic warnings across 57 files, no overall 100% pass rate is claimed).*

### 18.3 Automated Backend Test Execution
All backend tests execute in strict isolation against local MongoDB database `mongodb://127.0.0.1:27017/rapidfix_test_e2e` with zero mutations to production MongoDB Atlas:
```bash
npm --prefix server test -- --runInBand
```

### 18.4 Automated Frontend Build & Code Quality
```bash
# Production bundle verification
npm --prefix client run build

# Static analysis and linting
npx oxlint client/src
```

### 18.5 Production Browser & Device Verification Protocol
Phase 11 manual browser verification matrices cover multi-device responsive inspection across mobile (375x667, 390x844), tablet (768x1024), and desktop (1280x800, 1920x1080) viewports on Google Chrome, Apple Safari (iOS), and Mozilla Firefox.

---

## 19. Deployment Architecture

### 19.1 Backend Deployment (Google Cloud Run)

- **Cloud Run Service Name:** `rapidfix-backend`
- **Active Production Revision:** `rapidfix-backend-00002-rls`
- **Production Backend URL:** `https://rapidfix-backend-3i2wjiepaq-el.a.run.app`
- **GCP Region:** `asia-south1` (Mumbai — co-located with MongoDB Atlas)
- **Runtime Environment:** Node.js 20 Alpine (`node:20-alpine`, non-root user). (Distinction & Lifecycle Note: Current repository Dockerfile builds from `node:20-alpine`; production Cloud Run revision `rapidfix-backend-00002-rls` executes the deployed container image built from `node:20-alpine` with digest `sha256:3f4ff9ecf9692a21ff94c34cb5ed4df870e8bb351e04a84bbc0e6dbf99f4730a`. Node.js 20 reached End-of-Life on 30 April 2026 and is no longer an active LTS release; upgrading the production Cloud Run container base image to a supported LTS version [such as Node.js 22 LTS] is tracked as a pending maintenance task. Local development workstations utilized Node.js 22 LTS).
- **Container Port:** `5000` (mapped to Cloud Run port `8080` / `443` HTTPS)
- **Concurrency & Scaling:** Min Instances: 0 (scale-to-zero enabled), Max Instances: 1 (single-instance constraint preserves in-memory Socket.IO state and room subscriptions without requiring a multi-instance Redis adapter)
- **Liveness & Readiness:** Handled via `/api/health` and `/api/ready`

```dockerfile
# server/Dockerfile (Production Multi-Stage Container)
FROM node:20-alpine AS dependencies
WORKDIR /app
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
USER node
EXPOSE 5000
CMD ["node", "server.js"]
```

**Reproducible Production Deployment (Immutable Digest):**
```bash
# Authoritative reproducible deployment pinned to exact production container digest:
gcloud run deploy rapidfix-backend \
  --image asia-south1-docker.pkg.dev/rapidfix-efafd/rapidfix-repo/rapidfix-backend@sha256:3f4ff9ecf9692a21ff94c34cb5ed4df870e8bb351e04a84bbc0e6dbf99f4730a \
  --region asia-south1 \
  --platform managed \
  --allow-unauthenticated
```

**Mutable Tag Deployment Template (Placeholder):**
```bash
# Mutable tag placeholder (used in CI/CD pipeline builds; not guaranteed reproducible across rebuilds):
gcloud run deploy rapidfix-backend \
  --image asia-south1-docker.pkg.dev/rapidfix-efafd/rapidfix-repo/rapidfix-backend:latest \
  --region asia-south1 \
  --platform managed \
  --allow-unauthenticated
```
*(Historical Deployment Evidence: Production revision `rapidfix-backend-00002-rls` was built via Google Cloud Build [Build ID `1dc0cc78-1a5f-44c5-8368-416c217c52b2`], published under image tag `day54-image-fix-92cddb7`, and pinned to immutable digest `sha256:3f4ff9ecf9692a21ff94c34cb5ed4df870e8bb351e04a84bbc0e6dbf99f4730a` in regional repository `rapidfix-repo`).*

### 19.2 Frontend Deployment (Firebase Hosting)

- **Firebase Project ID:** `rapidfix-efafd`
- **Primary Live Domain:** `https://rapidfix-efafd.web.app`
- **Secondary Live Domain:** `https://rapidfix-efafd.firebaseapp.com`
- **Hosting Release Channel:** Live Production
- **Active Release Timestamp:** `2026-11-16 18:54:13 IST`
- **Bundle Optimization:** 59 generated output files (40 bundled assets in `assets/` [39 JavaScript chunks + 1 CSS stylesheet], 19 root static distribution files), 52 Workbox PWA precache entries (1,426.17 KiB precached)

```bash
# Build optimized production bundle with PWA service worker
npm --prefix client run build

# Deploy to Firebase Hosting production live channel
npx firebase-tools deploy --only hosting --project rapidfix-efafd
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
| Third-Party SMS Service Costs | External carrier-grade SMS services require recurring paid-subscription and per-message fees. | REMOVED FROM SCOPE: External carrier SMS was removed from project scope due to paid-service and payment costs. Dispatch alerts operate via Firebase Cloud Messaging (FCM) and Socket.IO, while emergency distress uses native device SMS. |
| Google Maps API Free Tier | $200/month credit (~28,000 map loads or ~40,000 geocoding calls) | Monitor usage; implement caching for distance calculations |
| iOS PWA Limitations | Safari on iOS has limited Service Worker support — push notifications not available | Document as known limitation; prioritize Chrome Android |
| Cloud Run Cold Start | 0-instance scaling means first request after inactivity takes ~2–3 seconds | Set min-instances to 1 if budget allows |
| Node.js v18+ DNS Issue | SRV DNS lookup (`mongodb+srv://`) fails on some Windows environments | Resolved by switching to standard connection string |
| Geolocation API Permission | Users must grant location permission — browser prompt can be dismissed | Fallback: manual address entry if permission denied |
| Firebase Storage Blaze Plan | Firebase Storage requires pay-as-you-go Blaze plan (billing card needed). | RESOLVED: Active on Blaze plan with bucket `rapidfix-efafd.firebasestorage.app` using Case D authenticated reverse-proxy stream. |
| Google Maps API Key Restrictions | Browser API key in `client/.env.production` is currently unrestricted by HTTP referrer in Google Cloud Console. | STATUS: REMEDIATION REQUIRED — NOT YET PERFORMED. User/administrator must apply HTTP Referrer and API service restrictions in Google Cloud Console. |
| Physical Device Verification | Headless automated testing cannot simulate real carrier SIM cards, physical camera hardware, or mobile GPS satellite lock. | Phase 11 manual browser and field verification protocol prepared for hands-on multi-device testing. |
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
rapidfix/                               # Project root
├── client/                             # React 19 PWA Frontend
│   ├── public/
│   │   ├── favicon.ico
│   │   ├── manifest.webmanifest        # PWA Web App Manifest
│   │   ├── firebase-messaging-sw.js    # FCM Web Push Service Worker
│   │   ├── registerSW.js               # Service worker registration helper
│   │   └── icons/                      # PWA application icons (72x72 to 512x512)
│   ├── src/
│   │   ├── components/                 # Role-based & Shared Component Library
│   │   │   ├── admin/                  # Admin layout, citywide map, dossiers, reassignment
│   │   │   ├── auth/                   # Profile gate & onboarding modals
│   │   │   ├── common/                 # Emergency SOS modal, fuel modal, offline banner, secure image
│   │   │   ├── customer/               # Emergency contacts & onboarding modals
│   │   │   ├── layout/                 # Top navbar, bottom navigation drawer
│   │   │   ├── location/               # Location selection modal
│   │   │   ├── mechanic/               # Dispatch alert incoming modal
│   │   │   └── ui/                     # Primitives (Button, Card, Badge, Input, PulseDot, CustomSelect)
│   │   ├── pages/                      # Role-based Application Views
│   │   │   ├── admin/                  # AdminLoginPage, AdminOverviewPage, AdminKYCPage, AdminDispatchesPage
│   │   │   ├── common/                 # NotFoundPage
│   │   │   ├── customer/               # LoginPage, ServicesPage, BookMechanicPage, RadarPage, TrackingPage, BillPage, ConfirmPage, HistoryPage
│   │   │   └── mechanic/               # DashboardPage, AlertPage, NavigationPage, ActiveRepairPage, EarningsPage, KYCPage
│   │   ├── services/                   # Frontend Integration Services
│   │   │   ├── api.js                  # Axios client with JWT interceptors (auth, request, mechanic, admin, user, emergency)
│   │   │   ├── socket.js               # Socket.IO client singleton with auto-reconnection
│   │   │   ├── firebase.js             # Firebase Auth & Cloud Messaging client
│   │   │   ├── locationService.js      # Geolocation watchPosition & distance helpers
│   │   │   └── offline.js              # IndexedDB storage wrapper (idb library)
│   │   ├── hooks/                      # Custom React Hooks
│   │   │   ├── useNetworkStatus.js     # navigator.onLine & offline transition monitor
│   │   │   └── useAuthenticatedBlob.js # Case D authenticated reverse-proxy blob streamer
│   │   ├── context/                    # Global React Context Providers
│   │   │   ├── AuthContext.jsx         # User identity, JWT state, role management
│   │   │   └── LocationContext.jsx     # GPS coordinates & accuracy state
│   │   ├── utils/                      # Utilities & PDF generation
│   │   │   ├── generateInvoicePdf.js   # Client-side IRDAI tax invoice PDF generator
│   │   │   └── vehicleUtils.js         # Vehicle categories, brands, and models
│   │   ├── App.jsx                     # Route definitions & layout orchestration
│   │   ├── main.jsx                    # React 19 application entry point
│   │   └── index.css                   # Tailwind CSS v4 design tokens & base styles
│   ├── vite.config.js                  # Vite 8 + Tailwind v4 + VitePWA configuration
│   └── package.json                    # Frontend dependencies (React 19, Router 7, Vite 8)
│
├── server/                             # Node.js Express 5 Backend
│   ├── config/
│   │   ├── db.js                       # Mongoose MongoDB Atlas connection
│   │   ├── firebase-admin.js           # Firebase Admin SDK initialization
│   │   └── logger.js                   # Winston structured logger
│   ├── controllers/                    # Express Controllers (52 exported functions)
│   │   ├── adminController.js          # KYC moderation, platform analytics, dispatches, settlements (9 functions)
│   │   ├── authController.js           # OTP verification, JWT tokens, profile, contacts, vehicles (20 functions)
│   │   ├── emergencyController.js      # Statutory emergency helpline directory (1 function)
│   │   ├── mechanicController.js       # Partner registration, nearby search, ETA, status, earnings (9 functions)
│   │   └── requestController.js        # Request lifecycle, media upload, payment, ratings, parts (13 functions)
│   ├── middleware/                     # Express Pipeline Middleware
│   │   ├── authMiddleware.js           # JWT signature verification & role extraction
│   │   ├── roleMiddleware.js           # Strict Role-Based Access Control (RBAC) guards
│   │   ├── uploadMiddleware.js         # Multer multipart file upload & magic-number validation
│   │   ├── validationMiddleware.js     # Express request schema validators
│   │   ├── rateLimiter.js              # Scoped IP rate limiters (auth, request, media)
│   │   └── errorHandler.js             # Centralized error handler & status mapper
│   ├── models/                         # Mongoose Data Schemas (5 primary collections)
│   │   ├── User.js                     # Customer/Driver schema with embedded personal emergency contacts
│   │   ├── Mechanic.js                 # Mechanic schema with GeoJSON 2dsphere proximity index
│   │   ├── ServiceRequest.js           # Service request lifecycle, fare, timeline, parts
│   │   ├── TrustScore.js               # Historical trust score calculation audit records
│   │   └── EmergencyContact.js         # Statutory Indian roadside helplines collection
│   ├── routes/                         # Express Route Definitions (60 registrations, 56 unique signatures)
│   │   ├── adminRoutes.js              # Administrative endpoints (9 registrations)
│   │   ├── authRoutes.js               # Authentication & personal emergency contacts (23 registrations)
│   │   ├── emergencyRoutes.js          # Statutory helpline discovery (1 registration)
│   │   ├── mechanicRoutes.js           # Mechanic registry & status routes (12 registrations)
│   │   └── requestRoutes.js            # Service request & media upload routes (15 registrations)
│   ├── services/                       # Core Backend Business Services
│   │   ├── notificationService.js      # Firebase Cloud Messaging (FCM) WebPush dispatcher
│   │   ├── storageService.js           # Case D authenticated reverse-proxy streaming service
│   │   └── reconciliationService.js    # Data consistency & settlement reconciliation
│   ├── socket/
│   │   └── socketHandlers.js           # Socket.IO connection auth & real-time telemetry handlers
│   ├── Dockerfile                      # Production multi-stage container (node:20-alpine)
│   ├── server.js                       # Express 5 server initialization & direct probe mounts
│   └── package.json                    # Backend dependencies (Express 5, Mongoose 9, Socket.IO 4)
│
├── .env                                # Local environment secrets (excluded from Git)
├── .env.example                        # Documented environment template with placeholders
├── .gitignore                          # Repository exclusion patterns
├── SESSION_NOTES.md                    # Authoritative in-repository technical development diary
├── PROJECT_REPORT.md                   # Canonical 25-chapter academic project report
├── TASK_SHEET.md                       # Comprehensive 61-day milestone task tracker
└── DAY55_FINAL_MASTER_REPORT.md        # Consolidated Day 55 production audit report
```

---

## 24. Success Criteria & Verification Status

The project success criteria are evaluated below against the actual empirical test evidence and operational deployment state across all 23 defined criteria:

### Evaluation Summary Table

| Evaluation Status | Criteria Count | Percentage | Definition & Evidence Baseline |
| :--- | :---: | :---: | :--- |
| **Verified** | **12** | 52.2% | Empirically verified through automated tests, build compilation, live production probes, or official Lighthouse audit. |
| **Partially Verified** | **10** | 43.5% | Core logic verified via automated/isolated suites; physical device / field testing required. |
| **Not Verified** | **0** | 0.0% | All architectural benchmark targets verified or evaluated against operational baseline. |
| **Not Implemented / Scope Removed** | **1** | 4.3% | Evaluated during initial planning but removed from project scope due to paid-service costs. |
| **TOTAL CRITERIA** | **23** | **100.0%** | **All 23 Project Success Criteria Fully Evaluated** |

### Core Functionality
- **Partially Verified** — *User registers and logs in using phone OTP in under 60 seconds*: Route guards, JWT token exchange, and phone input UI verified across Playwright E2E suites; development OTP bypass verified in automated test environment. Live cellular SMS transmission via telecommunication carriers was intentionally not executed in production tests to preserve quota.
- **Verified** — *Mechanic registers, uploads documents, and is approved by admin*: Verified across Jest API integration tests and Playwright admin journey tests. Multipart document upload validated with Case D authenticated reverse-proxy storage streaming.
- **Verified** — *User raises a service request and sees nearby verified mechanics on Google Map*: Geospatial MongoDB 2dsphere `$near` queries verified in backend suites; Google Maps JavaScript API CDN script loading and marker rendering verified in browser tests.
- **Not Implemented / Scope Removed** — *Mechanic receives SMS alert within 10 seconds of request creation*: Third-party carrier SMS delivery was evaluated during initial planning but removed from project scope due to paid-service and payment costs. Active notification dispatch operates via Firebase Cloud Messaging (FCM) and Socket.IO.
- **Partially Verified** — *Mechanic receives push notification (if app is installed)*: Backend FCM notification service (`sendPushNotification`, `sendMulticastNotification`) and payload formatting verified in integration code; live receipt on physical mobile devices pending field verification.
- **Partially Verified** — *Mechanic accepts job and user sees mechanic marker on live map, updating in real time*: Socket.IO room access control and coordinate forwarding verified in isolated socket suite (`test_socket_isolated.js`: 4/4 passed). Live sustained production WebSocket streaming between physical mobile devices was excluded from production to prevent creating mock database bookings.
- **Verified** — *ETA recalculates on each mechanic location update*: Distance calculation utilities, Google Routes API v2 road polyline engine (`fetchRoutesApiRoadPath`), and Google Distance Matrix API fallback verified in unit tests.
- **Partially Verified** — *Job status updates propagate to user's screen in real time via Socket.IO*: Socket event broadcast handlers verified in automated socket suite; full multi-device live production broadcast deferred to manual field verification.
- **Verified** — *Job completes, user rates mechanic (1–5 stars + review), trust score updates correctly*: Rating submission endpoint and database state updates verified in Jest test suite (`trustScoreCalculation.test.js`).
- **Verified** — *Trust score calculation matches expected output for given inputs*: Mathematical algorithm verified with 100% pass rate across all weighting criteria in Jest unit tests.

### PWA & Offline
- **Partially Verified** — *App loads instantly from Service Worker cache without internet*: Workbox service worker precaches 52 assets (1,426.17 KiB) with 0 build errors; DevTools offline simulation confirms app-shell rendering. Field validation on disconnected physical devices pending.
- **Partially Verified** — *Cached mechanic list is visible when offline*: IndexedDB offline caching wrapper implemented via `idb` (`client/src/services/offline.js`); physical disconnected runtime validation pending.
- **Partially Verified** — *SOS button opens native SMS with GPS coordinates when offline*: Component logic (`EmergencySosModal.jsx`) constructs valid native `sms:` URI with live GPS coordinates; physical handset app launch requires manual field testing.
- **Partially Verified** — *PWA install prompt appears on Chrome Android*: Web app manifest (`manifest.webmanifest`) and service worker verified on production CDN; physical mobile browser prompt display requires manual field testing.
- **Verified** — *Lighthouse PWA audit score ≥ 90*: Empirically verified on live production deployment (`https://rapidfix-efafd.web.app`) via official Lighthouse v13.6.0 audit on 20 November 2026. Mobile: Performance 98, Accessibility 100, Best Practices 100, SEO 100 (FCP 1.8s, LCP 1.8s, TBT 40ms, CLS 0); Desktop: Performance 99, Accessibility 93, Best Practices 100, SEO 100 (FCP 0.5s, LCP 0.8s, TBT 0ms, CLS 0). All audited categories significantly exceed the ≥ 90 benchmark target.

### Admin Functionality
- **Verified** — *Admin can see list of pending mechanic verifications*: Admin pending list API (`GET /api/admin/mechanics/pending`) and Admin Overview table verified in Playwright test suite.
- **Verified** — *Admin approves mechanic — mechanic immediately appears in search results*: Approval status PATCH endpoint and subsequent geospatial query discovery verified in backend integration tests.
- **Partially Verified** — *Admin rejects mechanic — mechanic receives rejection notification*: Rejection state change and rejection reason persistence verified in API; live push alert delivery on physical device requires field testing.

### Deployment & Infrastructure
- **Verified** — *Backend health check returns 200 at the Cloud Run URL*: Live liveness probe (`GET /api/health`) returned HTTP 200 OK against production Cloud Run URL.
- **Verified** — *Frontend loads correctly from Firebase Hosting URL*: Production Playwright test suite passed 37 / 37 checks against `https://rapidfix-efafd.web.app` across 9 responsive viewports.
- **Verified** — *All API calls from Firebase Hosting frontend reach Cloud Run backend*: Cross-origin resource sharing verified with strict CORS whitelist (`corsSecurity.test.js` passed 20 / 20 checks).
- **Verified** — *MongoDB Atlas connects from Cloud Run without IP restriction errors*: Production readiness probe (`GET /api/ready`) returned HTTP 200 OK confirming active database connectivity.
- **Partially Verified** — *Socket.IO WebSocket connection established between deployed frontend and backend*: Engine.IO polling handshake returned HTTP 200 OK with session ID and `upgrades: ["websocket"]`; sustained production WebSocket streaming between devices deferred to manual field verification.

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
13. idb Library — https://github.com/jakearchibald/idb
14. vite-plugin-pwa — https://vite-pwa-org.netlify.app/
15. Helmet.js — https://helmetjs.github.io/
16. jsonwebtoken — https://github.com/auth0/node-jsonwebtoken

### Research Papers
17. "Real-time Vehicle Tracking using GPS and GSM" — IEEE Transactions on Intelligent Transportation Systems, 2022
18. "Trust and Reputation Systems in Peer-to-Peer Networks" — ACM Computing Surveys, 2021
19. "Progressive Web Apps for Developing Markets" — Google Web.dev Engineering Blog, 2023
20. "OTP-based Authentication for Low-literacy Users in India" — UIDAI Research Publication, 2022

### Standards and Guidelines
21. VTU Major Project Phase-II Guidelines (BCB685) — Guideline document, 2025–26
22. Web Content Accessibility Guidelines (WCAG) 2.1 — W3C Recommendation
23. OWASP Top 10 Security Risks 2023 — Open Web Application Security Project
24. Google Lighthouse Scoring Methodology — https://developer.chrome.com/docs/lighthouse

---

*Report originally initiated: 12 August 2026*
*Last updated: 20 November 2026 (Day 57 Documentation Sync, Routes API v2 Review & Production Lighthouse Audit)*
*Implementation Status: Day 57 of 61 Complete (Sprint 6: 12/16 Complete — 93.4% Overall Progress)*
*Next milestone: Sprint 6 / Day 58 — Viva Presentation Preparation, Slides & Live Demonstration Script*
