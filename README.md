# RapidFix — Trust-Based Real-Time Roadside Assistance Platform

[![Tests](https://img.shields.io/badge/tests-229%20passed-brightgreen.svg)](docs/development/LOCAL_SETUP.md)
[![Build](https://img.shields.io/badge/build-passing-brightgreen.svg)](docs/development/LOCAL_SETUP.md)
[![Frontend](https://img.shields.io/badge/frontend-React%2019%20%7C%20Vite%20%7C%20Tailwind-blue.svg)](client/)
[![Backend](https://img.shields.io/badge/backend-Node.js%20%7C%20Express%205-green.svg)](server/)
[![Database](https://img.shields.io/badge/database-MongoDB%20%7C%20Mongoose-emerald.svg)](docs/architecture/SYSTEM_ARCHITECTURE.md)
[![Storage](https://img.shields.io/badge/cloud%20storage-Firebase%20Storage-orange.svg)](docs/operations/STORAGE_AND_MIGRATION.md)

RapidFix is a full-stack, trust-based roadside assistance platform engineered to bridge the gap between stranded motorists and certified local roadside mechanics across India.

---

## Key Highlights & Architectural Features

- **Real-Time GPS Radar & Dispatch:** Instant mechanic discovery and live tracking using Socket.IO and Google Maps API.
- **Dynamic Trust Score Algorithm:** Multi-factor algorithmic evaluation factoring in customer ratings, completion rates, and response times (Diamond, Gold, Silver, Bronze tiers).
- **Dual-Mode Cloud Storage Engine:** High-performance media streaming from Firebase Cloud Storage (`asia-south1`) with local filesystem fallback.
- **Offline-First PWA:** Progressive Web App with Service Worker caching and an offline native SMS Emergency SOS trigger with GPS coordinates.
- **Secure KYC Verification:** Admin command center for document verification (Aadhaar, driving licenses) with magic byte validation and strict JWT bearer protection.
- **Zero-Friction Handshake:** Automated 4-digit arrival PIN verification preventing false mechanic arrivals or premature billing.

---

## Technology Stack

| Domain | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, Tailwind CSS v4, Lucide React, pdf-lib, Workbox PWA |
| **Backend** | Node.js (v20+), Express 5, Socket.IO, Mongoose, Multer, Helmet, Winston |
| **Database** | MongoDB (Local / Atlas) with geospatial 2dsphere indexing |
| **Cloud Services** | Firebase Admin SDK, Firebase Cloud Messaging (FCM), Firebase Cloud Storage (`asia-south1`), Google Maps API |
| **Testing Harness** | Jest (229 automated backend tests), Supertest, Playwright E2E suite, Oxlint |

---

## Repository Structure

```
rapidfix/
├── client/                                    # Frontend React 19 PWA application
│   ├── public/                                # Web manifest, service workers, app icons
│   └── src/                                   # Components, pages, hooks, context
├── server/                                    # Backend Express API & WebSockets server
│   ├── config/                                # Database & Firebase Admin SDK initializers
│   ├── controllers/                           # API request controllers
│   ├── middleware/                            # Auth, security, and upload middleware
│   ├── models/                                # Mongoose data schemas
│   ├── routes/                                # Express API routes
│   ├── services/                              # Dual-mode storage and dispatch engines
│   ├── tests/                                 # 229 automated regression tests
│   └── uploads/                               # (Ignored) Immutable local upload fallback
├── docs/                                      # Comprehensive technical documentation
│   ├── architecture/                          # System architecture & VTU Project Report
│   │   ├── SYSTEM_ARCHITECTURE.md
│   │   └── PROJECT_REPORT.md
│   ├── api/                                   # API testing guide & Postman governance suite
│   │   ├── README.md
│   │   ├── RapidFix_API_Collection.postman_collection.json
│   │   └── RapidFix_Environment.postman_environment.json
│   ├── operations/                            # Dual-mode storage, migration & Docker guide
│   │   ├── STORAGE_AND_MIGRATION.md
│   │   └── DOCKER_SETUP.md
│   └── development/                           # Local setup & testing documentation
│       └── LOCAL_SETUP.md
├── .env.example                               # Sanitized root environment template
├── .gitignore                                 # Hardened Git ignore specifications
└── README.md                                  # Repository overview (this file)
```

---

## Quick Start & Local Development

### 1. Prerequisites
- Node.js (v20.x or higher)
- MongoDB running locally on `mongodb://127.0.0.1:27017/rapidfix`

### 2. Configuration
Copy the root `.env.example` template:
```bash
cp .env.example .env
```

### 3. Install & Run
```bash
# Install backend dependencies & start API
cd server
npm install
npm run dev

# In a separate terminal, install frontend dependencies & start Vite
cd ../client
npm install
npm run dev
```

For complete setup instructions, environment variables, and Playwright execution, see the [Local Setup Guide](docs/development/LOCAL_SETUP.md).

---

## Automated Test Harness

The backend includes 229 automated regression tests across 9 test suites covering authentication, role-based access control, request lifecycles, ratings, secure file uploads, and cloud storage streaming:

```bash
cd server
npm test
```

To run with full open handle and leak detection:
```bash
npm test -- --runInBand --detectOpenHandles --forceExit
```

---

## Documentation Index

- [System Architecture & Design](docs/architecture/SYSTEM_ARCHITECTURE.md)
- [Detailed VTU Academic Project Report](docs/architecture/PROJECT_REPORT.md)
- [API Documentation & Postman Governance Suite](docs/api/README.md)
- [Dual-Mode Storage & Cloud Migration Guide](docs/operations/STORAGE_AND_MIGRATION.md)
- [Backend Docker Containerization Guide](docs/operations/DOCKER_SETUP.md)
- [Local Setup & Testing Guide](docs/development/LOCAL_SETUP.md)

---

## Academic Credits

Developed as part of the Major Project Phase-II (BCB685), Department of Computer Science and Engineering, Visvesvaraya Technological University, Belagavi (2025–2026).
