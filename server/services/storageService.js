/**
 * ============================================================================
 * FILE: server/services/storageService.js
 * ============================================================================
 *
 * DUAL-MODE STORAGE SERVICE (DAY 52 - STAGE B)
 *
 * ARCHITECTURAL RESPONSIBILITIES:
 * 1. Dual-Mode Reference Resolution:
 *    - Existing local files:   '/uploads/filename.ext'
 *    - Firebase Storage:       'storage://folder/object-name.ext'
 *    - Approved external URLs: 'https://...'
 * 2. Privacy & PII Elimination:
 *    - Cloud object paths use cryptographically random UUIDs.
 *    - NEVER contains phone numbers, Aadhaar numbers, names, or vehicle plates.
 * 3. Stream-Based Reliability:
 *    - Streams data directly to/from Google Cloud Storage / local disk.
 *    - Never buffers large binary files entirely in Node.js process memory.
 *    - Cleans up partial/failed uploads on stream interruption or error.
 * 4. Strict Non-Bypass Security:
 *    - This service does NOT grant authorization; authorization remains the
 *      strict duty of Express controllers and secureUploadMiddleware.
 * ============================================================================
 */

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { getStorageBucket, defaultBucketName, validateStorageConfig, activeProjectId } = require('../config/firebase-admin');
const logger = require('../config/logger');

const UPLOAD_DIR = path.resolve(__dirname, '../uploads');

/**
 * Allowed top-level namespaces for cloud objects in Firebase Storage
 */
const ALLOWED_CLOUD_FOLDERS = Object.freeze([
  'kyc',
  'requests',
  'profiles',
  'temp_tests',
]);

/**
 * Common MIME map for content type detection
 */
const MIME_MAP = Object.freeze({
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png':  'image/png',
  '.webp': 'image/webp',
  '.pdf':  'application/pdf',
  '.webm': 'audio/webm',
  '.mp3':  'audio/mpeg',
  '.mp4':  'video/mp4',
  '.wav':  'audio/wav',
});

/**
 * Validates a relative cloud storage object path
 * Enforces:
 * - No directory traversal ('..')
 * - No leading or trailing slashes
 * - Allowed top-level directory prefix ('kyc/', 'requests/', 'profiles/', 'temp_tests/')
 * - Valid file extension
 */
function validateStoragePath(cloudPath) {
  if (!cloudPath || typeof cloudPath !== 'string') {
    return { isValid: false, error: 'Storage path must be a non-empty string.' };
  }

  const normalized = cloudPath.trim();

  // Reject path traversal, null bytes, backslashes, leading slash
  if (
    normalized.includes('..') ||
    normalized.includes('\0') ||
    normalized.includes('\\') ||
    normalized.startsWith('/') ||
    normalized.endsWith('/')
  ) {
    return { isValid: false, error: 'Path contains prohibited characters or traversal sequences.' };
  }

  const parts = normalized.split('/');
  if (parts.length < 2) {
    return { isValid: false, error: 'Cloud storage path must reside inside an authorized folder namespace.' };
  }

  const [folder, ...rest] = parts;
  if (!ALLOWED_CLOUD_FOLDERS.includes(folder)) {
    return {
      isValid: false,
      error: `Prohibited folder namespace "${folder}". Allowed namespaces: ${ALLOWED_CLOUD_FOLDERS.join(', ')}.`,
    };
  }

  const fileName = rest.join('/');
  if (!fileName || fileName.includes('/')) {
    return { isValid: false, error: 'Sub-nesting beyond primary folder namespace is not permitted.' };
  }

  const ext = path.extname(fileName).toLowerCase();
  if (!ext || !MIME_MAP[ext]) {
    return { isValid: false, error: `Unsupported or missing file extension "${ext}".` };
  }

  return { isValid: true, folder, fileName, cleanPath: normalized };
}

/**
 * Resolves any storage reference into its concrete type and target metadata.
 * Does not throw; returns { isValid: false, error } on invalid input (fails closed).
 *
 * @param {string} reference
 * @returns {Object} Resolution details
 */
function resolveStorageReference(reference) {
  if (!reference || typeof reference !== 'string') {
    return {
      type: 'invalid',
      isValid: false,
      raw: reference,
      error: 'Storage reference must be a non-empty string.',
    };
  }

  const trimmed = reference.trim();

  // ── Format 1: Cloud Storage Reference ('storage://folder/filename.ext') ────
  if (trimmed.startsWith('storage://')) {
    const rawPath = trimmed.replace(/^storage:\/\//, '');
    const pathCheck = validateStoragePath(rawPath);

    if (!pathCheck.isValid) {
      return {
        type: 'invalid',
        isValid: false,
        raw: trimmed,
        error: `Invalid cloud storage reference: ${pathCheck.error}`,
      };
    }

    return {
      type: 'cloud',
      isValid: true,
      raw: trimmed,
      cloudPath: pathCheck.cleanPath,
      folder: pathCheck.folder,
      fileName: pathCheck.fileName,
      cloudBucket: defaultBucketName,
    };
  }

  // ── Format 2: Existing Local Uploads ('/uploads/filename.ext' or 'uploads/...') ──
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('uploads/')) {
    // Check for traversal or forbidden sequences before basename extraction
    if (trimmed.includes('..') || trimmed.includes('\0') || trimmed.includes('\\')) {
      return {
        type: 'invalid',
        isValid: false,
        raw: trimmed,
        error: 'Path traversal detected in local file reference.',
      };
    }

    const stripped = trimmed.replace(/^\/?uploads\//, '');
    if (stripped.includes('/')) {
      return {
        type: 'invalid',
        isValid: false,
        raw: trimmed,
        error: 'Subdirectory traversal is not permitted for local uploads.',
      };
    }

    const bareFilename = path.basename(stripped);
    const targetLocalPath = path.resolve(UPLOAD_DIR, bareFilename);

    // Path traversal check: must resolve strictly inside UPLOAD_DIR
    if (!targetLocalPath.startsWith(UPLOAD_DIR) || targetLocalPath === UPLOAD_DIR) {
      return {
        type: 'invalid',
        isValid: false,
        raw: trimmed,
        error: 'Path traversal detected in local file reference.',
      };
    }

    return {
      type: 'local',
      isValid: true,
      raw: trimmed,
      fileName: bareFilename,
      localPath: targetLocalPath,
    };
  }

  // ── Format 3: External Approved URL ('https://...') ────────────────────────
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    try {
      const parsedUrl = new URL(trimmed);
      return {
        type: 'external',
        isValid: true,
        raw: trimmed,
        url: parsedUrl.href,
        hostname: parsedUrl.hostname,
      };
    } catch {
      return {
        type: 'invalid',
        isValid: false,
        raw: trimmed,
        error: 'Malformed external URL reference.',
      };
    }
  }

  // ── Format 4: Unknown / Unsupported / Malformed ───────────────────────────
  return {
    type: 'invalid',
    isValid: false,
    raw: trimmed,
    error: 'Unrecognized storage reference schema. Expected /uploads/..., storage://..., or https://...',
  };
}

/**
 * Generates a canonical, privacy-preserving cloud storage reference
 *
 * @param {'kyc'|'requests'|'profiles'|'temp_tests'} folder
 * @param {string} extension (e.g. '.pdf', '.jpg')
 * @returns {string} Canonical storage URI (e.g. 'storage://kyc/a1b2c3d4-....pdf')
 */
function generateCanonicalCloudRef(folder, extension) {
  if (!ALLOWED_CLOUD_FOLDERS.includes(folder)) {
    throw new Error(`Invalid storage folder "${folder}". Must be one of: ${ALLOWED_CLOUD_FOLDERS.join(', ')}`);
  }

  const cleanExt = extension.startsWith('.') ? extension.toLowerCase() : `.${extension.toLowerCase()}`;
  if (!MIME_MAP[cleanExt]) {
    throw new Error(`Unsupported file extension "${cleanExt}".`);
  }

  // Generate cryptographically random UUID - strictly NO PII
  const randomId = crypto.randomUUID();
  const cloudPath = `${folder}/${randomId}${cleanExt}`;

  return `storage://${cloudPath}`;
}

/**
 * Streams a readable stream into a Google Cloud Storage object
 *
 * @param {import('stream').Readable} readableStream Source stream
 * @param {string} cloudPath Relative bucket path (e.g. 'kyc/uuid.pdf')
 * @param {Object} [options]
 * @param {string} [options.contentType]
 * @param {Object} [options.metadata]
 * @param {string} [options.bucketName]
 * @returns {Promise<{ storageRef: string, cloudPath: string, size: number, contentType: string }>}
 */
async function uploadStream(readableStream, cloudPath, options = {}) {
  const pathCheck = validateStoragePath(cloudPath);
  if (!pathCheck.isValid) {
    throw new Error(`Upload rejected: ${pathCheck.error}`);
  }

  const ext = path.extname(cloudPath).toLowerCase();
  const contentType = options.contentType || MIME_MAP[ext] || 'application/octet-stream';
  const bucket = getStorageBucket(options.bucketName);
  const file = bucket.file(pathCheck.cleanPath);

  return new Promise((resolve, reject) => {
    let bytesWritten = 0;
    let isSettled = false;

    const writeStream = file.createWriteStream({
      metadata: {
        contentType,
        metadata: {
          uploadedAt: new Date().toISOString(),
          projectId: activeProjectId,
          ...(options.metadata || {}),
        },
      },
      resumable: false,
    });

    readableStream.on('data', (chunk) => {
      bytesWritten += chunk.length;
    });

    readableStream.on('error', async (readErr) => {
      if (isSettled) return;
      isSettled = true;
      logger.error(`[storageService] Read stream error during upload to ${pathCheck.cleanPath}: ${readErr.message}`);
      writeStream.destroy();
      try {
        await file.delete({ ignoreNotFound: true });
      } catch (_) {}
      reject(new Error(`Source stream failed: ${readErr.message}`));
    });

    writeStream.on('error', async (writeErr) => {
      if (isSettled) return;
      isSettled = true;
      logger.error(`[storageService] Write stream error for ${pathCheck.cleanPath}: ${writeErr.message}`);
      try {
        await file.delete({ ignoreNotFound: true });
      } catch (_) {}
      reject(new Error(`Cloud upload stream failed: ${writeErr.message}`));
    });

    writeStream.on('finish', () => {
      if (isSettled) return;
      isSettled = true;
      const storageRef = `storage://${pathCheck.cleanPath}`;
      logger.info(`[storageService] Successfully streamed cloud object: ${storageRef} (${bytesWritten} bytes)`);
      resolve({
        storageRef,
        cloudPath: pathCheck.cleanPath,
        size: bytesWritten,
        contentType,
      });
    });

    readableStream.pipe(writeStream);
  });
}

/**
 * Streams a local disk file to a cloud storage object
 *
 * @param {string} localFilePath Absolute path to file on disk
 * @param {string} cloudPath Target path in bucket
 * @param {Object} [options]
 */
async function uploadLocalFileToCloud(localFilePath, cloudPath, options = {}) {
  if (!fs.existsSync(localFilePath)) {
    throw new Error(`Source local file does not exist: ${localFilePath}`);
  }

  const stat = fs.statSync(localFilePath);
  if (!stat.isFile()) {
    throw new Error(`Source path is not a file: ${localFilePath}`);
  }

  const readStream = fs.createReadStream(localFilePath);
  return uploadStream(readStream, cloudPath, options);
}

/**
 * Retrieves a Readable stream for a given storage reference (local or cloud)
 *
 * @param {string} storageRef
 * @returns {Promise<{ stream: import('stream').Readable, contentType: string, size?: number, type: 'local'|'cloud' }>}
 */
async function getObjectStream(storageRef) {
  const resolved = resolveStorageReference(storageRef);

  if (!resolved.isValid) {
    throw new Error(`Cannot retrieve stream: ${resolved.error}`);
  }

  if (resolved.type === 'local') {
    if (!fs.existsSync(resolved.localPath)) {
      throw new Error(`Local file not found on server: ${resolved.fileName}`);
    }
    const stat = fs.statSync(resolved.localPath);
    const ext = path.extname(resolved.fileName).toLowerCase();
    const contentType = MIME_MAP[ext] || 'application/octet-stream';
    const stream = fs.createReadStream(resolved.localPath);

    return {
      stream,
      contentType,
      size: stat.size,
      type: 'local',
    };
  }

  if (resolved.type === 'cloud') {
    const bucket = getStorageBucket();
    const file = bucket.file(resolved.cloudPath);

    const [exists] = await file.exists();
    if (!exists) {
      throw new Error(`Cloud storage object not found: ${resolved.cloudPath}`);
    }

    const [metadata] = await file.getMetadata();
    const stream = file.createReadStream();

    return {
      stream,
      contentType: metadata.contentType || 'application/octet-stream',
      size: Number(metadata.size) || 0,
      type: 'cloud',
    };
  }

  throw new Error(`Streaming is not supported for storage type "${resolved.type}".`);
}

/**
 * Checks whether an object exists in storage (local or cloud)
 *
 * @param {string} storageRef
 * @returns {Promise<boolean>}
 */
async function exists(storageRef) {
  const resolved = resolveStorageReference(storageRef);
  if (!resolved.isValid) return false;

  if (resolved.type === 'local') {
    return fs.existsSync(resolved.localPath);
  }

  if (resolved.type === 'cloud') {
    try {
      const bucket = getStorageBucket();
      const [doesExist] = await bucket.file(resolved.cloudPath).exists();
      return Boolean(doesExist);
    } catch (err) {
      logger.warn(`[storageService] Exists check failed for ${resolved.cloudPath}: ${err.message}`);
      return false;
    }
  }

  return false;
}

/**
 * Deletes a storage object.
 * Local deletion is restricted to temporary or test files only to protect existing uploads.
 *
 * @param {string} storageRef
 * @param {Object} [options]
 * @param {boolean} [options.allowLocalDelete=false]
 * @returns {Promise<boolean>}
 */
async function deleteObject(storageRef, options = {}) {
  const resolved = resolveStorageReference(storageRef);
  if (!resolved.isValid) return false;

  if (resolved.type === 'cloud') {
    try {
      const bucket = getStorageBucket();
      await bucket.file(resolved.cloudPath).delete({ ignoreNotFound: true });
      logger.info(`[storageService] Deleted cloud object: ${resolved.cloudPath}`);
      return true;
    } catch (err) {
      logger.error(`[storageService] Failed to delete cloud object ${resolved.cloudPath}: ${err.message}`);
      return false;
    }
  }

  if (resolved.type === 'local') {
    if (!options.allowLocalDelete) {
      throw new Error('Local upload deletion is prohibited by system safety policy.');
    }
    if (fs.existsSync(resolved.localPath)) {
      fs.unlinkSync(resolved.localPath);
      return true;
    }
    return false;
  }

  return false;
}

/**
 * Retrieves metadata for a storage object
 *
 * @param {string} storageRef
 * @returns {Promise<{ size: number, contentType: string, updated?: Date, type: 'local'|'cloud' }>}
 */
async function getMetadata(storageRef) {
  const resolved = resolveStorageReference(storageRef);
  if (!resolved.isValid) {
    throw new Error(`Cannot retrieve metadata: ${resolved.error}`);
  }

  if (resolved.type === 'local') {
    if (!fs.existsSync(resolved.localPath)) {
      throw new Error(`File not found: ${resolved.fileName}`);
    }
    const stat = fs.statSync(resolved.localPath);
    const ext = path.extname(resolved.fileName).toLowerCase();
    return {
      size: stat.size,
      contentType: MIME_MAP[ext] || 'application/octet-stream',
      updated: stat.mtime,
      type: 'local',
      metadata: {},
    };
  }

  if (resolved.type === 'cloud') {
    const bucket = getStorageBucket();
    const file = bucket.file(resolved.cloudPath);
    const [metadata] = await file.getMetadata();
    return {
      size: Number(metadata.size) || 0,
      contentType: metadata.contentType || 'application/octet-stream',
      updated: metadata.updated ? new Date(metadata.updated) : new Date(),
      type: 'cloud',
      metadata: metadata.metadata || {},
    };
  }

  throw new Error(`Metadata retrieval not supported for storage type "${resolved.type}".`);
}

/**
 * Processes a Multer-uploaded file, streaming it to Firebase Cloud Storage with
 * automatic local fallback and immediate cleanup of staging files.
 *
 * @param {Express.Multer.File} file Multer file object
 * @param {'kyc'|'requests'|'profiles'} folder Storage folder namespace
 * @param {Object} [options]
 * @returns {Promise<{ storageRef: string, storageMode: 'cloud'|'local_fallback', size: number, contentType: string, warning?: string }>}
 */
async function processUploadedFile(file, folder, options = {}) {
  if (!file) {
    throw new Error('No file provided for upload processing.');
  }

  const ext = path.extname(file.originalname || file.filename).toLowerCase();

  // Primary Attempt: Cloud Upload via Stream
  try {
    const cloudRef = generateCanonicalCloudRef(folder, ext);
    const cloudPath = cloudRef.replace(/^storage:\/\//, '');

    const readStream = fs.createReadStream(file.path);
    const result = await uploadStream(readStream, cloudPath, {
      contentType: file.mimetype,
      metadata: {
        originalName: path.basename(file.originalname || file.filename),
        field: file.fieldname,
        ...(options.metadata || {}),
      },
      bucketName: options.bucketName,
    });

    // Cloud upload succeeded: unlink local staged file to keep local disk clean
    try {
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
    } catch (cleanupErr) {
      logger.warn(`[storageService] Staging file cleanup notice: ${cleanupErr.message}`);
    }

    return {
      storageRef: result.storageRef,
      storageMode: 'cloud',
      size: result.size,
      contentType: result.contentType,
    };
  } catch (cloudErr) {
    logger.warn(`[storageService] Cloud upload failed; activating safe local fallback: ${cloudErr.message}`);

    // Verify local file exists on disk
    if (!fs.existsSync(file.path)) {
      throw new Error(`Cloud upload failed and local file is missing: ${cloudErr.message}`);
    }

    const stat = fs.statSync(file.path);
    const localRef = `/uploads/${file.filename}`;

    return {
      storageRef: localRef,
      storageMode: 'local_fallback',
      size: stat.size,
      contentType: file.mimetype,
      warning: `Stored locally due to cloud notice: ${cloudErr.message}`,
    };
  }
}

module.exports = {
  resolveStorageReference,
  validateStoragePath,
  generateCanonicalCloudRef,
  uploadStream,
  uploadLocalFileToCloud,
  getObjectStream,
  exists,
  deleteObject,
  getMetadata,
  processUploadedFile,
  ALLOWED_CLOUD_FOLDERS,
  MIME_MAP,
};
