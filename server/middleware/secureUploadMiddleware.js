/**
 * ============================================================================
 * FILE: server/middleware/secureUploadMiddleware.js
 * ============================================================================
 *
 * SECURE LOCAL UPLOAD DELIVERY MIDDLEWARE (DAY 52 - STAGE A)
 *
 * RESPONSIBILITIES:
 * 1. Replaces unauthenticated static file delivery (/uploads) with database-driven
 *    ownership and role-based authorization.
 * 2. Enforces strict zero-trust access:
 *    - Mechanic KYC documents (Aadhaar, DL, Police Cert, RC, Workshop, Toolkit):
 *      Accessible strictly to the owning mechanic or an authorized administrator.
 *    - Service Request breakdown media, photos, audio:
 *      Accessible strictly to the incident customer, assigned mechanic, or admin.
 *    - Platform profile photos:
 *      Accessible strictly to authenticated RapidFix users.
 *    - Unmapped / legacy orphaned files:
 *      DENIED BY DEFAULT (HTTP 403) to prevent leaking unverified files.
 * 3. Prevents path traversal, directory probing, and arbitrary filesystem access.
 * 4. Never exposes physical server filesystem paths to clients.
 * ============================================================================
 */

const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const Mechanic = require('../models/Mechanic');
const ServiceRequest = require('../models/ServiceRequest');
const User = require('../models/User');
const logger = require('../config/logger');
const storageService = require('../services/storageService');
const { ALLOWED_CLOUD_FOLDERS } = storageService;

const UPLOAD_DIR = path.resolve(__dirname, '../uploads');

/**
 * Maps common file extensions to secure Content-Type headers
 */
const MIME_MAP = {
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png':  'image/png',
  '.webp': 'image/webp',
  '.pdf':  'application/pdf',
  '.webm': 'audio/webm',
  '.mp3':  'audio/mpeg',
  '.mp4':  'video/mp4',
  '.wav':  'audio/wav',
};

/**
 * Escapes regex control characters for safe MongoDB queries
 */
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Streams a validated file to the response with strict security headers
 */
const streamFile = (res, filePath) => {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_MAP[ext] || 'application/octet-stream';

  res.setHeader('Content-Type', contentType);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  const readStream = fs.createReadStream(filePath);
  readStream.on('error', (streamErr) => {
    logger.error(`[secureUploadHandler] Stream error: ${streamErr.message}`);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: 'Failed to stream requested file.' });
    }
  });

  readStream.pipe(res);
};

/**
 * Streams a cloud storage object to the response with strict security headers
 */
const streamCloudObject = async (res, storageRef) => {
  try {
    const { stream, contentType, size } = await storageService.getObjectStream(storageRef);
    res.setHeader('Content-Type', contentType);
    if (size) res.setHeader('Content-Length', size);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    stream.on('error', (streamErr) => {
      logger.error(`[secureUploadHandler] Cloud stream error: ${streamErr.message}`);
      if (!res.headersSent) {
        res.status(500).json({ success: false, message: 'Failed to stream cloud storage file.' });
      }
    });

    stream.pipe(res);
  } catch (err) {
    logger.error(`[secureUploadHandler] Cloud retrieval error for ${storageRef}: ${err.message}`);
    if (!res.headersSent) {
      res.status(404).json({ success: false, message: 'Cloud storage object not found or unavailable.' });
    }
  }
};

/**
 * Resolves local file on disk and streams if safe and present
 */
const streamLocalFile = (res, safeFilename) => {
  const targetPath = path.resolve(UPLOAD_DIR, safeFilename);

  // Canonical directory boundary check: must reside directly inside UPLOAD_DIR
  if (!targetPath.startsWith(UPLOAD_DIR) || targetPath === UPLOAD_DIR) {
    return res.status(403).json({
      success: false,
      message: 'Access denied: Path traversal detected.',
    });
  }

  // Physical existence check on local disk
  if (!fs.existsSync(targetPath)) {
    return res.status(404).json({
      success: false,
      message: 'File not found on server.',
    });
  }

  try {
    const stat = fs.statSync(targetPath);
    if (!stat.isFile()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Target is not a file.',
      });
    }
  } catch {
    return res.status(404).json({
      success: false,
      message: 'File not found on server.',
    });
  }

  return streamFile(res, targetPath);
};

/**
 * Dispatches streaming to cloud object or local file depending on reference schema
 */
const streamTargetRecord = async (res, targetRef, safeFilename) => {
  if (targetRef && targetRef.startsWith('storage://')) {
    return streamCloudObject(res, targetRef);
  }
  return streamLocalFile(res, safeFilename);
};

/**
 * Express Route Handler: GET /uploads/:filename (and wildcards)
 */
const secureUploadHandler = async (req, res, next) => {
  try {
    // ── 1. Path Traversal & Sanity Validation ───────────────────────────────
    // Decode incoming URI path (strip leading slash)
    const rawPath = decodeURIComponent(req.path || '').replace(/^\//, '');

    // Strict boundary guards: reject any path traversal attempts
    if (
      !rawPath ||
      rawPath === '.' ||
      rawPath.includes('..') ||
      rawPath.includes('\\') ||
      rawPath.includes('\0')
    ) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Invalid or prohibited file path.',
      });
    }

    const pathParts = rawPath.split('/').filter(Boolean);
    if (pathParts.length > 2) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Excessive subdirectory nesting.',
      });
    }

    if (pathParts.length === 2) {
      const [folder] = pathParts;
      if (!ALLOWED_CLOUD_FOLDERS.includes(folder)) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: Prohibited folder namespace.',
        });
      }
    }

    const safeFilename = path.basename(rawPath);
    if (!safeFilename || safeFilename === '.') {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Invalid filename.',
      });
    }

    // ── 2. Authentication Extraction ─────────────────────────────────────────
    // Strict RFC 6750: Accepts Bearer token strictly from Authorization header.
    // Query parameter token authentication is completely prohibited.
    if (req.query && (req.query.token || req.query.access_token)) {
      return res.status(400).json({
        success: false,
        message: 'Query parameter authentication is prohibited. Pass token via Authorization: Bearer header.',
      });
    }

    let user = null;
    const authHeader = req.headers.authorization;
    let rawToken = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      rawToken = authHeader.split(' ')[1];
    }

    if (rawToken) {
      try {
        const decoded = jwt.verify(rawToken, process.env.JWT_SECRET);
        user = {
          id: decoded.id,
          _id: decoded.id,
          role: decoded.role,
          phone: decoded.phone,
        };
      } catch (jwtErr) {
        if (jwtErr.name === 'TokenExpiredError') {
          return res.status(401).json({
            success: false,
            message: 'Authentication failed: Authorization token has expired.',
          });
        }
        return res.status(401).json({
          success: false,
          message: 'Authentication failed: Invalid authorization token.',
        });
      }
    }

    // ── 3. Database Ownership & Sensitivity Classification ──────────────────
    const escapedName = escapeRegex(safeFilename);

    // Case A: Check Mechanic Compliance & KYC Documents
    const mechanic = await Mechanic.findOne({
      'documents.fileUrl': { $regex: escapedName },
    });

    if (mechanic) {
      const doc = Array.isArray(mechanic.documents)
        ? mechanic.documents.find((d) => d && d.fileUrl && d.fileUrl.includes(safeFilename))
        : null;

      // Unauthenticated request to private KYC document
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required to access confidential mechanic document.',
        });
      }

      const isOwningMechanic = user.id && user.id.toString() === mechanic._id.toString();
      const isSystemAdmin = user.role === 'admin';

      if (!isOwningMechanic && !isSystemAdmin) {
        logger.warn(
          `[secureUploadHandler] Unauthorized KYC access attempt: user=${user.id} role=${user.role} targetMechanic=${mechanic._id}`
        );
        return res.status(403).json({
          success: false,
          message: 'Access denied: You do not have permission to view this document.',
        });
      }

      const targetRef = doc ? doc.fileUrl : null;
      return streamTargetRecord(res, targetRef, safeFilename);
    }

    // Case B: Check Service Request Breakdown Media & Voice Distress Notes
    const serviceRequest = await ServiceRequest.findOne({
      $or: [
        { 'issueMedia.fileUrl': { $regex: escapedName } },
        { issuePhotos: { $regex: escapedName } },
        { vehiclePlatePhoto: { $regex: escapedName } },
        { issueAudio: { $regex: escapedName } },
        { workPhotos: { $regex: escapedName } },
      ],
    });

    if (serviceRequest) {
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required to access service request media.',
        });
      }

      const isBookingCustomer =
        user.id &&
        serviceRequest.userId &&
        user.id.toString() === serviceRequest.userId.toString();

      const isAssignedMechanic =
        user.id &&
        serviceRequest.mechanicId &&
        user.id.toString() === serviceRequest.mechanicId.toString();

      // Enforces genuine request eligibility: must be a mechanic in broadcastedTo during pending/broadcasted status
      const isEligibleBroadcastMechanic =
        user.id &&
        user.role === 'mechanic' &&
        Array.isArray(serviceRequest.broadcastedTo) &&
        serviceRequest.broadcastedTo.some((id) => id && id.toString() === user.id.toString()) &&
        ['pending', 'broadcasted'].includes(serviceRequest.status);

      const isSystemAdmin = user.role === 'admin';

      if (!isBookingCustomer && !isAssignedMechanic && !isEligibleBroadcastMechanic && !isSystemAdmin) {
        logger.warn(
          `[secureUploadHandler] Unauthorized request media access attempt: user=${user.id} role=${user.role} requestId=${serviceRequest._id}`
        );
        return res.status(403).json({
          success: false,
          message: 'Access denied: You are not authorized to view this service request media.',
        });
      }

      let matchedRef = null;
      if (Array.isArray(serviceRequest.issueMedia)) {
        const found = serviceRequest.issueMedia.find((m) => m && m.fileUrl && m.fileUrl.includes(safeFilename));
        if (found) matchedRef = found.fileUrl;
      }
      if (!matchedRef && Array.isArray(serviceRequest.issuePhotos)) {
        matchedRef = serviceRequest.issuePhotos.find((p) => typeof p === 'string' && p.includes(safeFilename));
      }
      if (!matchedRef && typeof serviceRequest.vehiclePlatePhoto === 'string' && serviceRequest.vehiclePlatePhoto.includes(safeFilename)) {
        matchedRef = serviceRequest.vehiclePlatePhoto;
      }
      if (!matchedRef && typeof serviceRequest.issueAudio === 'string' && serviceRequest.issueAudio.includes(safeFilename)) {
        matchedRef = serviceRequest.issueAudio;
      }
      if (!matchedRef && Array.isArray(serviceRequest.workPhotos)) {
        matchedRef = serviceRequest.workPhotos.find((p) => typeof p === 'string' && p.includes(safeFilename));
      }

      return streamTargetRecord(res, matchedRef, safeFilename);
    }

    // Case C: Check User or Mechanic Platform Profile Photos
    const userWithPhoto = await User.findOne({ profilePhoto: { $regex: escapedName } });
    const mechanicWithPhoto = await Mechanic.findOne({ profilePhoto: { $regex: escapedName } });

    if (userWithPhoto || mechanicWithPhoto) {
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required to view platform profile photos.',
        });
      }

      // Any authenticated user on RapidFix can view profile photos (e.g. on radar cards or dispatch headers)
      const matchedRef = userWithPhoto ? userWithPhoto.profilePhoto : mechanicWithPhoto.profilePhoto;
      return streamTargetRecord(res, matchedRef, safeFilename);
    }

    // Case D: Staged Customer Request Media (uploaded prior to ServiceRequest creation in MongoDB)
    // Enforces strict zero-trust: Verifies server-controlled cloud object ownership metadata
    if (pathParts.length === 2 && pathParts[0] === 'requests') {
      const candidateRef = `storage://requests/${safeFilename}`;
      const objectExists = await storageService.exists(candidateRef);

      if (objectExists) {
        if (!user) {
          return res.status(401).json({
            success: false,
            message: 'Authentication required to access staged request media.',
          });
        }

        const objectMeta = await storageService.getMetadata(candidateRef);
        const ownerUserId = objectMeta.metadata?.userId;

        const isUploader =
          user.id &&
          ownerUserId &&
          user.id.toString() === ownerUserId.toString();

        const isSystemAdmin = user.role === 'admin';

        if (!isUploader && !isSystemAdmin) {
          logger.warn(
            `[secureUploadHandler] Unauthorized staged upload access attempt: user=${user.id} role=${user.role} targetOwner=${ownerUserId}`
          );
          return res.status(403).json({
            success: false,
            message: 'Access denied: You do not have permission to view this staged request media.',
          });
        }

        return streamTargetRecord(res, candidateRef, safeFilename);
      }
    }

    // Case E: File exists on local disk, but CANNOT be mapped to any MongoDB document
    // Strict Zero-Trust Guard: Deny access by default to unmapped/legacy orphaned files
    const localCheckPath = path.resolve(UPLOAD_DIR, safeFilename);
    if (localCheckPath.startsWith(UPLOAD_DIR) && fs.existsSync(localCheckPath)) {
      logger.warn(
        `[secureUploadHandler] Unmapped file access denied by default: ${safeFilename} (requester: ${user ? user.id : 'anonymous'})`
      );
      return res.status(403).json({
        success: false,
        message: 'Access denied: File ownership and classification could not be verified in database.',
      });
    }

    // Otherwise, it does not exist anywhere on server
    return res.status(404).json({
      success: false,
      message: 'File not found on server.',
    });
  } catch (handlerErr) {
    logger.error(`[secureUploadHandler] Unexpected error: ${handlerErr.message}`);
    return res.status(500).json({
      success: false,
      message: 'Internal error while processing file request.',
    });
  }
};

module.exports = { secureUploadHandler };

