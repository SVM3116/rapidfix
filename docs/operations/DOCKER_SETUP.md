# RapidFix Backend Docker Setup & Containerization Guide

This guide documents the containerization architecture, build procedures, and runtime configuration for the RapidFix backend REST API and Socket.IO gateway (`server/`).

> [!NOTE]
> This guide covers **local containerization and packaging only**. Cloud deployment (Google Cloud Run / Kubernetes) is planned for a subsequent production infrastructure phase.

---

## 1. Prerequisites

To build and run the backend container locally, the following tools are required:

* **Docker Engine** (v20.10.0+) or **Docker Desktop** (macOS, Windows, or Linux).
* **Node.js LTS** (v20.x or v22.x) if building or running tests locally without Docker.
* A running **MongoDB** instance (local daemon or hosted MongoDB Atlas URI).
* Active Firebase project credentials for `rapidfix-efafd`.

---

## 2. Docker Architecture & File Locations

* **Dockerfile:** `server/Dockerfile` (Multi-stage build based on `node:20-alpine`).
* **Docker Ignore:** `server/.dockerignore` and `.dockerignore`.
* **Exposed Port:** `5000` (configurable via `PORT` environment variable).
* **Security Context:** Runs as unprivileged non-root user `node` (UID/GID 1000).
* **Health Check:** Integrated native Node.js HTTP probe targeting `/api/health`.

### Multi-Stage Build Stages
1. **Stage 1 (`dependencies`):** Installs production dependencies deterministically using `npm ci --omit=dev --ignore-scripts` and caches Alpine packages.
2. **Stage 2 (`runner`):** Lean production image containing only production source code and runtime dependencies. Excludes development dependencies, test suites, local uploads, database backups, logs, and sensitive `.env` files.

---

## 3. Building the Container Image

The container image can be built from either the repository root or the `server/` directory:

### Option A: Build from Repository Root (Recommended)
```bash
docker build -t rapidfix-backend:latest -f server/Dockerfile server/
```

### Option B: Build from Server Subdirectory
```bash
cd server
docker build -t rapidfix-backend:latest .
```

---

## 4. Environment Variables Reference

The container requires the following runtime environment variables injected via `-e` or an env-file (never bake secrets into the Docker image):

| Variable | Required? | Default | Description |
| :--- | :--- | :--- | :--- |
| `MONGODB_URI` | **Required** | None | Full MongoDB connection string (e.g. Atlas SRV URI or local daemon). |
| `JWT_SECRET` | **Required** | None | Cryptographic secret for signing authentication JWTs (minimum 32 chars). |
| `PORT` | Optional | `5000` | HTTP and WebSocket listening port inside the container. |
| `NODE_ENV` | Optional | `production` | Node.js runtime environment mode. |
| `CLIENT_URL` | Optional | `http://localhost:8080` | Allowed CORS origin for the frontend Single-Page Application. |
| `ALLOWED_ORIGINS` | Optional | None | Comma-separated list of allowed CORS origins (e.g. `http://localhost:8080,https://rapidfix.web.app`). |
| `FIREBASE_PROJECT_ID` | Optional | `rapidfix-efafd` | Firebase project identifier. |
| `FIREBASE_STORAGE_BUCKET`| Optional | `rapidfix-efafd.firebasestorage.app` | Target Firebase Cloud Storage bucket. |

---

## 5. Firebase Admin Authentication Modes

The backend supports three deterministic credential modes configured in `server/config/firebase-admin.js`:

### Mode 1: Local File Mount (Development / Staging Containers)
Mount the local `serviceAccountKey.json` read-only into `/app/config/serviceAccountKey.json`:
```bash
docker run -d \
  --name rapidfix-api \
  -p 5000:5000 \
  -e MONGODB_URI="mongodb+srv://user:pass@cluster.mongodb.net/rapidfix?retryWrites=true&w=majority" \
  -e JWT_SECRET="your_secure_development_jwt_secret_key_here" \
  -e CLIENT_URL="http://localhost:8080" \
  -v "$(pwd)/server/config/serviceAccountKey.json:/app/config/serviceAccountKey.json:ro" \
  rapidfix-backend:latest
```

### Mode 2: Environment Variables (CI / Automated Testing)
Inject credentials directly via environment variables:
```bash
docker run -d \
  --name rapidfix-api \
  -p 5000:5000 \
  -e MONGODB_URI="mongodb+srv://user:pass@cluster.mongodb.net/rapidfix" \
  -e JWT_SECRET="your_secure_jwt_secret" \
  -e FIREBASE_CLIENT_EMAIL="firebase-adminsdk-fbsvc@rapidfix-efafd.iam.gserviceaccount.com" \
  -e FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----\n" \
  rapidfix-backend:latest
```

### Mode 3: Google Application Default Credentials (ADC for Cloud Run)
When deployed to **Google Cloud Run**, the container automatically acquires credentials via ADC attached to the Cloud Run service identity. No key files or private key environment variables are required:
```bash
# Deployed automatically by Cloud Run service account
gcloud run deploy rapidfix-backend \
  --image gcr.io/rapidfix-efafd/backend:latest \
  --set-env-vars MONGODB_URI="...",JWT_SECRET="..."
```

---

## 6. Verifying Container Health

Once running, verify the container status and health check:

```bash
# 1. Check container process and health status
docker ps --filter "name=rapidfix-api"

# 2. Query the native health endpoint
curl -i http://localhost:5000/api/health
```

Expected response (`HTTP/1.1 200 OK`):
```json
{
  "status": "OK",
  "message": "RapidFix API is running",
  "timestamp": "2026-11-15T13:00:00.000Z"
}
```

### Inspecting Container Logs
```bash
docker logs -f rapidfix-api
```

Expected startup log output:
```
Firebase Admin SDK initialized using local_file (project: rapidfix-efafd)
MongoDB Connected: cluster0.mongodb.net
Server running on port 5000 in production mode
```

---

## 7. Troubleshooting Common Issues

1. **`MongoDB Connection Error: connect ECONNREFUSED 127.0.0.1:27017`**
   * *Cause:* Inside a Docker container, `127.0.0.1` refers to the container itself, not the host machine.
   * *Resolution:* When connecting to a local MongoDB on the host machine, use `mongodb://host.docker.internal:27017/rapidfix` (macOS/Windows) or use a MongoDB Atlas cloud URI.
2. **`Firebase Admin configuration error: No valid credentials found`**
   * *Cause:* `serviceAccountKey.json` is missing and no environment variables or ADC credentials were provided.
   * *Resolution:* Mount the key file read-only using `-v`, or provide `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY`.
3. **`Error: EACCES: permission denied, mkdir '/app/uploads'`**
   * *Cause:* A host volume was mounted over `/app/uploads` without granting write permissions to the non-root `node` user (UID 1000).
   * *Resolution:* Ensure host directory permissions allow UID 1000 to read and write.

---

## 8. Summary of Excluded Assets (`.dockerignore`)

The build context explicitly blocks sensitive and non-production files:
* Secrets: `.env`, `.env.*`, `serviceAccountKey.json`, `*serviceAccount*`
* Runtime Data: `server/uploads/` (193 local uploads), `server/backups/`, `server/logs/`
* Development & Test Artifacts: `node_modules/`, `server/coverage/`, `test-results/`, `audit/`
* Documentation: All `*.md`, `*.docx`, `*.pdf` files.
