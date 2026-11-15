# RapidFix Dual-Mode Storage & Cloud Migration Operations Guide

## Overview

RapidFix utilizes a **dual-mode storage architecture** implemented in `server/services/storageService.js`. The engine supports streaming uploads and authenticated downloads from **Firebase Cloud Storage** while maintaining seamless fallback support for existing local filesystem uploads.

---

## 1. Cloud Storage Configuration

- **Firebase Project ID:** `rapidfix-efafd`
- **Default Storage Bucket:** `rapidfix-efafd.firebasestorage.app`
- **GCP Region:** `asia-south1` (Mumbai, India)
- **Security Policy:** Uniform Bucket-Level Access (UBLA) enabled. Accidental public reads are strictly prohibited; all media objects are served exclusively through authenticated backend proxy endpoints with JWT validation.

### Canonical Storage Reference Format

Cloud-backed assets use the canonical scheme:
```
storage://<folder>/<uuid>.<ext>
```
Supported folders:
- `kyc/`: Mechanic KYC identification documents (Aadhaar cards, driving licences, trade certificates).
- `requests/`: Roadside breakdown photos, vehicle damage snapshots, repair invoice attachments.

Supported file types:
- Images: `image/jpeg` (`.jpg`, `.jpeg`), `image/png` (`.png`), `image/webp` (`.webp`).
- Documents: `application/pdf` (`.pdf`).

---

## 2. Reference Resolution Workflow

When a client requests media or the backend processes a record:

```mermaid
flowchart TD
    Req["Media Request (e.g. GET /api/mechanics/:id/document/:type)"] --> AuthCheck{"Valid JWT & Authorized Role?"}
    AuthCheck -- No --> Deny["HTTP 401 / 403 Forbidden"]
    AuthCheck -- Yes --> ParseRef["storageService.resolveFileReference(ref)"]
    ParseRef --> CheckType{"Reference Type"}
    CheckType -- "storage://..." --> CloudStream["Stream from Firebase Cloud Storage Bucket"]
    CheckType -- "/uploads/..." --> LocalStream["Stream from local server/uploads/ directory"]
    CheckType -- "https://..." --> ExternalRedirect["HTTP 302 Redirect to External URL"]
    CheckType -- "Invalid / Traversal" --> Err["Fail Closed (HTTP 400/404)"]
    CloudStream --> Send["Pipe HTTP Response with Secure MIME & Headers"]
    LocalStream --> Send
```

---

## 3. Upload Security Guardrails (`secureUploadMiddleware.js`)

All file uploads pass through multi-layer verification before reaching the storage engine:
1. **Magic Byte Verification:** Inspects the first 4–8 bytes of incoming file streams to ensure true binary format matches declared extension (detects polyglot exploits and renamed binaries).
2. **MIME Whitelisting:** Enforces strictly approved MIME types (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`).
3. **Dangerous Extension Blocking:** Automatically rejects executable extensions (`.exe`, `.sh`, `.php`, `.js`, etc.).
4. **File Size Limits:** 5 MB maximum for request photos; 10 MB maximum for KYC PDF documents.
5. **Memory-Only Buffering:** Uses Multer memory storage; stream upload writes directly to the cloud without writing temporary files to container disk.

---

## 4. Local File Preservation Policy

The local upload directory `server/uploads/` (193 files) serves as an immutable local fallback. Deletion of local files is strictly forbidden by storage policy to ensure zero data loss during cloud transition.
