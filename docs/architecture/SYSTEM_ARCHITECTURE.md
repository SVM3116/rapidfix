# RapidFix System Architecture & Technical Specifications

For the comprehensive, 1,451-line academic and algorithmic project report, please refer to [`PROJECT_REPORT.md`](./PROJECT_REPORT.md).

---

## 1. High-Level Architecture Overview

RapidFix is designed as a three-tier, cloud-native roadside assistance platform:

```mermaid
flowchart TD
    subgraph ClientLayer["Frontend Client Tier (PWA)"]
        CustomerUI["Customer Mobile / Desktop PWA<br>(React 19 + Vite + Tailwind)"]
        MechanicUI["Mechanic Field App<br>(GPS Radar, Dispatch Alert Modal)"]
        AdminUI["Admin KYC Command Center<br>(Document Previews, Approvals)"]
        SW["Service Worker & IndexedDB<br>(Offline-first Caching, SOS Fallback)"]
    end

    subgraph APILayer["Backend Application Tier (Express 5 + Node.js)"]
        APIGateway["Express API Router<br>(CORS, Helmet, Rate Limiters)"]
        AuthModule["JWT & Role Middleware<br>(Customer, Mechanic, Admin)"]
        DispatchEngine["Real-time Dispatch Engine<br>(Socket.IO Events & Geo-matching)"]
        StorageEngine["Dual-Mode Storage Service<br>(Firebase Storage & Local Fallback)"]
        SecurityUpload["Secure Upload Middleware<br>(Magic Bytes, MIME Validation)"]
    end

    subgraph DataLayer["Persistence & Cloud Tier"]
        MongoDB[("MongoDB Database<br>(Users, Mechanics, Requests, Reviews)")]
        GCS[("Firebase Cloud Storage<br>(Bucket: rapidfix-efafd.firebasestorage.app)")]
        LocalUploads[("Local Filesystem Fallback<br>(server/uploads/ - 193 files)")]
    end

    CustomerUI <-->|HTTP / REST| APIGateway
    CustomerUI <-->|WebSockets| DispatchEngine
    MechanicUI <-->|WebSockets| DispatchEngine
    MechanicUI <-->|HTTP / REST| APIGateway
    AdminUI <-->|HTTP / REST| APIGateway

    APIGateway --> AuthModule
    AuthModule --> SecurityUpload
    SecurityUpload --> StorageEngine
    StorageEngine --> GCS
    StorageEngine --> LocalUploads
    APIGateway --> MongoDB
    DispatchEngine --> MongoDB
```

---

## 2. Core Architectural Pillars

### 1. Trust Score Engine
Mechanics are dynamically evaluated using a multi-factor scoring formula:
$$\text{Trust Score} = w_1 \cdot \text{Rating} + w_2 \cdot \text{Completion Rate} + w_3 \cdot \text{Response Time Score}$$
Mechanics are partitioned into achievement tiers:
- **Diamond Tier:** 500+ completed jobs, score $\ge 4.5$.
- **Gold Tier:** 200+ completed jobs, score $\ge 4.0$.
- **Silver Tier:** 50+ completed jobs, score $\ge 3.5$.
- **Bronze Tier:** New or unrated mechanics.

### 2. Dual-Mode Media & Document Storage
- Cloud objects are referenced canonicalized as `storage://<folder>/<uuid>.<ext>`.
- Legacy references `/uploads/<file>.<ext>` are resolved from local storage.
- All media downloads are protected by JWT authentication to prevent unauthorized document scraping.

### 3. Offline-First Emergency SOS
When highway cellular data is unavailable, the PWA service worker provides an emergency SOS screen allowing stranded motorists to trigger a native SMS broadcast with pre-formatted GPS coordinates to emergency contacts.

### 4. Real-Time Notification & Verification Handshake
- **Real-Time Dispatch Alerts:** Driven by **Socket.IO WebSockets** for low-latency in-app alerts and **Firebase Cloud Messaging (FCM)** for background push notifications to mechanic devices.
- **Physical Arrival Handshake:** Uses a cryptographically generated, in-app **4-digit PIN** displayed on the customer's tracking screen and entered by the mechanic to transition requests to `in_progress`. Cellular SMS gateways (e.g., MSG91) proposed in early design specifications were replaced by this zero-cost, tamper-resistant in-app handshake.
- **Offline Emergency SOS:** Device-native SMS (`sms:` URI scheme) is retained exclusively as a zero-connectivity fail-safe protocol for motorists to dispatch pre-formatted GPS coordinates to emergency contacts.
