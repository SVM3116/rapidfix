# RapidFix API Testing Guide & Postman Governance Suite

This directory contains the official API testing collection and local development environment for the RapidFix backend.

## Contents

- **`RapidFix_API_Collection.postman_collection.json`**: Official Postman v2.1.0 collection covering 57+ API endpoints across 14 functional directories.
- **`RapidFix_Environment.postman_environment.json`**: Sanitized local development environment template targeting `http://localhost:5000`.

---

## 1. Importing into Postman

1. Open Postman.
2. Click **Import** (top left).
3. Select both `RapidFix_API_Collection.postman_collection.json` and `RapidFix_Environment.postman_environment.json`.
4. In the top-right environment dropdown, select **RapidFix Local Dev Environment**.

---

## 2. Environment Configuration

The environment file is pre-configured with safe local placeholders:

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `baseUrl` | `http://localhost:5000` | Local Express backend API URL |
| `adminEmail` | `admin@rapidfix.com` | Default admin seed account |
| `adminPassword` | *[Empty]* | Provided during local runtime |
| `customerToken` | *[Auto-populated]* | JWT token extracted on customer login |
| `mechanicToken` | *[Auto-populated]* | JWT token extracted on mechanic login |
| `adminToken` | *[Auto-populated]* | JWT token extracted on admin login |
| `serviceRequestId`| *[Auto-populated]* | Extracted from request lifecycle runs |
| `arrivalOtp` | *[Auto-populated]* | 4-digit arrival OTP generated upon dispatch |

> [!NOTE]
> All tokens and passwords in `RapidFix_Environment.postman_environment.json` are initialized empty or as placeholders. Tokens are automatically extracted and populated into Postman variables by the collection's pre-request and test scripts upon authentication.

---

## 3. Directory Breakdown

The collection is organized into 14 functional folders:

1. `01_System_Health`: Health check and system readiness endpoints (`GET /api/health`).
2. `02_Authentication`: Customer, mechanic, and admin registration and login flows (`POST /api/auth/*`).
3. `03_Customer_Profile`: User profile retrieval, modification, and password update.
4. `04_Customer_Addresses`: Saved roadside emergency address book management.
5. `05_Customer_Garage`: Vehicle fleet registration (car, bike, commercial).
6. `06_Emergency_SOS`: Offline-first SOS broadcast trigger.
7. `07_Mechanic_Onboarding`: Mechanic profile creation and KYC document submission (`/api/mechanics/register`).
8. `08_Mechanic_Discovery`: Geospatial radar query finding nearby available mechanics (`GET /api/mechanics/nearby`).
9. `09_Mechanic_Operations`: Mechanic availability toggle, active job tracking, and status updates.
10. `10_Service_Requests_Lifecycle`: End-to-end request state machine (Created -> Accepted -> En Route -> Arrived -> In Progress -> Completed).
11. `11_Ratings_TrustScore`: Multi-dimensional reviews and dynamic trust score evaluation.
12. `12_Admin_Command_Center`: Admin KYC document verification, mechanic approval, and dispatch analytics.
13. `13_Negative_Missing_Fields`: Automated input validation tests.
14. `14_Negative_Security_RBAC`: Role-based access control and tamper rejection tests.
