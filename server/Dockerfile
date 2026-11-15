# ==============================================================================
# RAPIDFIX BACKEND PRODUCTION DOCKERFILE
# Multi-stage production container for Express 5 REST API & Socket.IO Gateway
# Node.js 20 LTS Alpine | Non-Root User | Lean & Secure
# ==============================================================================

# ─── Stage 1: Dependencies ───────────────────────────────────────────────────
FROM node:20-alpine AS dependencies

WORKDIR /app

# Install build prerequisites if any native tooling is required
RUN apk add --no-cache libc6-compat

# Install dependencies deterministically from lockfile (excluding devDependencies)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

# ─── Stage 2: Production Runner ───────────────────────────────────────────────
FROM node:20-alpine AS runner

LABEL maintainer="RapidFix Engineering Team <support@rapidfix.local>"
LABEL org.opencontainers.image.title="RapidFix Backend API & Socket.IO Gateway"
LABEL org.opencontainers.image.description="Production container for RapidFix roadside assistance backend"
LABEL org.opencontainers.image.vendor="RapidFix"

WORKDIR /app

# Set production environment variables
ENV NODE_ENV=production
ENV PORT=5000

# Create runtime directories for logs and fallback uploads with correct permissions
RUN mkdir -p /app/uploads /app/logs && chown -R node:node /app

# Copy production node_modules from dependencies stage
COPY --from=dependencies --chown=node:node /app/node_modules ./node_modules

# Copy production package manifests
COPY --chown=node:node package.json package-lock.json ./

# Copy application source code
COPY --chown=node:node server.js ./
COPY --chown=node:node config/ ./config/
COPY --chown=node:node controllers/ ./controllers/
COPY --chown=node:node middleware/ ./middleware/
COPY --chown=node:node models/ ./models/
COPY --chown=node:node routes/ ./routes/
COPY --chown=node:node services/ ./services/
COPY --chown=node:node socket/ ./socket/

# Ensure non-root user executes the application
USER node

# Expose backend HTTP and WebSocket port
EXPOSE 5000

# Native Node.js health check hitting the verified /api/health endpoint
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "const http = require('http'); const req = http.get('http://127.0.0.1:' + (process.env.PORT || 5000) + '/api/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1); }); req.on('error', () => process.exit(1));"

# Launch backend application using production command
CMD ["node", "server.js"]
