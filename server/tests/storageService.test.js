/**
 * ============================================================================
 * FILE: server/tests/storageService.test.js
 * ============================================================================
 *
 * STAGE B - FIREBASE CLOUD STORAGE & DUAL-MODE SERVICE UNIT TESTS
 *
 * Tests the configuration, dual-mode reference resolution, stream-based
 * uploads, stream-based reads, reliability cleanup, and security controls
 * using isolated Jest mocks.
 * ============================================================================
 */

const { EventEmitter, Readable } = require('stream');
const path = require('path');
const fs = require('fs');

// Mock firebase-admin before requiring storageService
const mockFileDelete = jest.fn().mockResolvedValue([{}]);
const mockFileExists = jest.fn().mockResolvedValue([true]);
const mockFileGetMetadata = jest.fn().mockResolvedValue([{
  size: '1024',
  contentType: 'application/pdf',
  updated: '2026-11-14T08:00:00.000Z',
}]);

let mockWriteStream;
const mockCreateWriteStream = jest.fn().mockImplementation((options) => {
  mockWriteStream = new EventEmitter();
  mockWriteStream.destroy = jest.fn();
  mockWriteStream.writable = true;
  mockWriteStream.write = jest.fn().mockReturnValue(true);
  mockWriteStream.end = jest.fn().mockImplementation(() => {
    process.nextTick(() => mockWriteStream.emit('finish'));
  });
  return mockWriteStream;
});

const mockCreateReadStream = jest.fn().mockImplementation(() => {
  return Readable.from([Buffer.from('Mock Cloud Object Stream Payload')]);
});

const mockBucketFile = jest.fn().mockReturnValue({
  createWriteStream: mockCreateWriteStream,
  createReadStream: mockCreateReadStream,
  delete: mockFileDelete,
  exists: mockFileExists,
  getMetadata: mockFileGetMetadata,
});

const mockBucket = {
  name: 'rapidfix-efafd.firebasestorage.app',
  file: mockBucketFile,
};

jest.mock('../config/firebase-admin', () => {
  const actualValidation = (bucketName, projectId) => {
    if (!bucketName || typeof bucketName !== 'string' || !bucketName.trim()) {
      throw new Error('Firebase Storage configuration error: Storage bucket name is missing.');
    }
    const cleanBucket = bucketName.trim();
    if (!projectId || typeof projectId !== 'string' || !projectId.trim()) {
      throw new Error('Firebase Storage configuration error: Firebase Project ID is missing.');
    }
    const cleanProject = projectId.trim();
    if (!cleanBucket.includes(cleanProject)) {
      throw new Error(
        `Firebase Storage configuration mismatch: Bucket "${cleanBucket}" does not belong to active project "${cleanProject}".`
      );
    }
    return cleanBucket;
  };

  return {
    app: {},
    auth: {},
    messaging: {},
    storage: {
      bucket: jest.fn().mockReturnValue(mockBucket),
    },
    getStorageBucket: jest.fn().mockReturnValue(mockBucket),
    validateStorageConfig: actualValidation,
    activeProjectId: 'rapidfix-efafd',
    defaultBucketName: 'rapidfix-efafd.firebasestorage.app',
  };
});

const storageService = require('../services/storageService');
const { validateStorageConfig } = require('../config/firebase-admin');

describe('Day 52 Stage B - Dual-Mode Storage Service & Reference Resolution', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFileExists.mockResolvedValue([true]);
    mockFileDelete.mockResolvedValue([{}]);
    mockFileGetMetadata.mockResolvedValue([{
      size: '1024',
      contentType: 'application/pdf',
      updated: '2026-11-14T08:00:00.000Z',
    }]);
  });

  // ── 1. Configuration Validation ───────────────────────────────────────────
  describe('Phase B Configuration Scaffolding', () => {
    test('Requirement B.1: Missing bucket configuration throws descriptive error', () => {
      expect(() => validateStorageConfig(null, 'rapidfix-efafd')).toThrow(
        /Storage bucket name is missing/i
      );
      expect(() => validateStorageConfig('', 'rapidfix-efafd')).toThrow(
        /Storage bucket name is missing/i
      );
    });

    test('Requirement B.2: Missing project ID throws descriptive error', () => {
      expect(() => validateStorageConfig('rapidfix-efafd.firebasestorage.app', null)).toThrow(
        /Firebase Project ID is missing/i
      );
    });

    test('Requirement B.3: Bucket from mismatched project fails validation', () => {
      expect(() =>
        validateStorageConfig('rapidfix-1e837.firebasestorage.app', 'rapidfix-efafd')
      ).toThrow(/does not belong to active project/i);
    });

    test('Requirement B.4: Valid bucket matching active project succeeds', () => {
      const valid = validateStorageConfig('rapidfix-efafd.firebasestorage.app', 'rapidfix-efafd');
      expect(valid).toBe('rapidfix-efafd.firebasestorage.app');
    });
  });

  // ── 2. Reference Resolution ───────────────────────────────────────────────
  describe('Phase D Dual-Mode Reference Resolution', () => {
    test('Requirement D.1: Existing local /uploads/ reference resolves safely', () => {
      const res = storageService.resolveStorageReference('/uploads/sample_aadhaar.pdf');
      expect(res.isValid).toBe(true);
      expect(res.type).toBe('local');
      expect(res.fileName).toBe('sample_aadhaar.pdf');
      expect(res.localPath).toMatch(/uploads[/\\]sample_aadhaar\.pdf$/);
    });

    test('Requirement D.2: Valid cloud storage:// reference resolves with metadata', () => {
      const ref = 'storage://kyc/a1b2c3d4-e5f6-7890-abcd-ef0123456789.pdf';
      const res = storageService.resolveStorageReference(ref);
      expect(res.isValid).toBe(true);
      expect(res.type).toBe('cloud');
      expect(res.folder).toBe('kyc');
      expect(res.fileName).toBe('a1b2c3d4-e5f6-7890-abcd-ef0123456789.pdf');
      expect(res.cloudPath).toBe('kyc/a1b2c3d4-e5f6-7890-abcd-ef0123456789.pdf');
      expect(res.cloudBucket).toBe('rapidfix-efafd.firebasestorage.app');
    });

    test('Requirement D.3: External HTTPS reference resolves cleanly', () => {
      const res = storageService.resolveStorageReference('https://maps.googleapis.com/maps/api/staticmap');
      expect(res.isValid).toBe(true);
      expect(res.type).toBe('external');
      expect(res.hostname).toBe('maps.googleapis.com');
    });

    test('Requirement D.4: Path traversal in local reference fails closed', () => {
      const res = storageService.resolveStorageReference('/uploads/../../.env');
      expect(res.isValid).toBe(false);
      expect(res.type).toBe('invalid');
      expect(res.error).toMatch(/Path traversal/i);
    });

    test('Requirement D.5: Path traversal in cloud reference fails closed', () => {
      const res = storageService.resolveStorageReference('storage://kyc/../../secrets.json');
      expect(res.isValid).toBe(false);
      expect(res.type).toBe('invalid');
    });

    test('Requirement D.6: Unauthorized cloud folder namespace fails closed', () => {
      const res = storageService.resolveStorageReference('storage://admin_secret/file.pdf');
      expect(res.isValid).toBe(false);
      expect(res.type).toBe('invalid');
      expect(res.error).toMatch(/Prohibited folder namespace/i);
    });

    test('Requirement D.7: Unsupported file scheme (e.g. ftp://, s3://) fails closed', () => {
      const res1 = storageService.resolveStorageReference('s3://my-bucket/file.png');
      expect(res1.isValid).toBe(false);
      expect(res1.type).toBe('invalid');

      const res2 = storageService.resolveStorageReference('ftp://files.example.com/doc.pdf');
      expect(res2.isValid).toBe(false);
      expect(res2.type).toBe('invalid');
    });

    test('Requirement D.8: Empty or non-string input fails closed safely', () => {
      expect(storageService.resolveStorageReference(null).isValid).toBe(false);
      expect(storageService.resolveStorageReference('').isValid).toBe(false);
      expect(storageService.resolveStorageReference(12345).isValid).toBe(false);
    });
  });

  // ── 3. Privacy & Canonical Reference Generation ───────────────────────────
  describe('Phase C Privacy & Canonical Storage Path Generation', () => {
    test('Requirement C.1: generateCanonicalCloudRef produces randomized UUID paths without PII', () => {
      const ref = storageService.generateCanonicalCloudRef('kyc', '.pdf');
      expect(ref).toMatch(/^storage:\/\/kyc\/[0-9a-f-]{36}\.pdf$/);

      // Verify no PII is contained
      expect(ref).not.toMatch(/\+91/);
      expect(ref).not.toMatch(/[0-9]{12}/); // No 12-digit Aadhaar pattern
    });

    test('Requirement C.2: Rejects invalid folders during reference generation', () => {
      expect(() => storageService.generateCanonicalCloudRef('unauthorized_zone', '.jpg')).toThrow(
        /Invalid storage folder/i
      );
    });

    test('Requirement C.3: Rejects unsupported file extensions during generation', () => {
      expect(() => storageService.generateCanonicalCloudRef('requests', '.exe')).toThrow(
        /Unsupported file extension/i
      );
    });
  });

  // ── 4. Streaming Uploads & Interruption Reliability ───────────────────────
  describe('Phase E Stream Uploads & Failure Recovery', () => {
    test('Requirement E.1: Streams data to cloud object without buffering full file in memory', async () => {
      const data = Buffer.from('Mock stream payload chunk for test');
      const readStream = Readable.from([data]);

      // Trigger finish on writeStream when pipe executes
      mockCreateWriteStream.mockImplementationOnce((options) => {
        const ws = new EventEmitter();
        ws.destroy = jest.fn();
        process.nextTick(() => {
          ws.emit('finish');
        });
        return ws;
      });

      const result = await storageService.uploadStream(readStream, 'kyc/sample-test.pdf');
      expect(result.storageRef).toBe('storage://kyc/sample-test.pdf');
      expect(result.contentType).toBe('application/pdf');
      expect(mockCreateWriteStream).toHaveBeenCalledWith(
        expect.objectContaining({
          resumable: false,
          metadata: expect.objectContaining({
            contentType: 'application/pdf',
          }),
        })
      );
    });

    test('Requirement E.2: Upload stream cleans up incomplete object on write stream error', async () => {
      const data = Buffer.from('Partial upload bytes');
      const readStream = Readable.from([data]);

      mockCreateWriteStream.mockImplementationOnce(() => {
        const ws = new EventEmitter();
        ws.destroy = jest.fn();
        process.nextTick(() => {
          ws.emit('error', new Error('GCS write connection reset'));
        });
        return ws;
      });

      await expect(
        storageService.uploadStream(readStream, 'requests/broken-upload.jpg')
      ).rejects.toThrow(/Cloud upload stream failed/i);

      // Assert partial object deletion was triggered for cleanup
      expect(mockFileDelete).toHaveBeenCalledWith({ ignoreNotFound: true });
    });

    test('Requirement E.3: Source read stream error cancels upload and cleans up partial object', async () => {
      const brokenReadStream = new Readable({
        read() {
          this.destroy(new Error('Local disk read aborted'));
        },
      });

      let capturedWs;
      mockCreateWriteStream.mockImplementationOnce(() => {
        capturedWs = new EventEmitter();
        capturedWs.destroy = jest.fn();
        return capturedWs;
      });

      await expect(
        storageService.uploadStream(brokenReadStream, 'requests/aborted-read.png')
      ).rejects.toThrow(/Source stream failed/i);

      expect(mockFileDelete).toHaveBeenCalledWith({ ignoreNotFound: true });
    });
  });

  // ── 5. Stream Reads & Metadata ───────────────────────────────────────────
  describe('Phase E Cloud Reads & Metadata', () => {
    test('Requirement E.4: Retrieves cloud object as a stream when object exists', async () => {
      mockFileExists.mockResolvedValueOnce([true]);
      mockFileGetMetadata.mockResolvedValueOnce([{
        size: '2048',
        contentType: 'image/jpeg',
      }]);

      const streamResult = await storageService.getObjectStream('storage://requests/evidence.jpg');
      expect(streamResult.type).toBe('cloud');
      expect(streamResult.contentType).toBe('image/jpeg');
      expect(streamResult.size).toBe(2048);
      expect(streamResult.stream).toBeDefined();
    });

    test('Requirement E.5: Throws clear error when cloud object does not exist', async () => {
      mockFileExists.mockResolvedValueOnce([false]);

      await expect(
        storageService.getObjectStream('storage://kyc/missing-file.pdf')
      ).rejects.toThrow(/Cloud storage object not found/i);
    });

    test('Requirement E.6: Retrieves cloud object metadata accurately', async () => {
      mockFileGetMetadata.mockResolvedValueOnce([{
        size: '5120',
        contentType: 'application/pdf',
        updated: '2026-11-14T08:30:00.000Z',
      }]);

      const meta = await storageService.getMetadata('storage://kyc/doc.pdf');
      expect(meta.type).toBe('cloud');
      expect(meta.size).toBe(5120);
      expect(meta.contentType).toBe('application/pdf');
    });
  });

  // ── 6. Safety & Security Guardrails ──────────────────────────────────────
  describe('Security & Data Preservation Guardrails', () => {
    test('Requirement S.1: Local file deletion is prohibited by safety policy', async () => {
      await expect(
        storageService.deleteObject('/uploads/aadhaar_mechanic.pdf')
      ).rejects.toThrow(/Local upload deletion is prohibited by system safety policy/i);
    });

    test('Requirement S.2: Accidental public access prevention: createWriteStream never sets publicRead', async () => {
      const readStream = Readable.from([Buffer.from('Security Test')]);

      mockCreateWriteStream.mockImplementationOnce((opts) => {
        // Assert no public ACL option is requested
        expect(opts.predefinedAcl).toBeUndefined();
        expect(opts.public).toBeUndefined();
        const ws = new EventEmitter();
        ws.destroy = jest.fn();
        process.nextTick(() => ws.emit('finish'));
        return ws;
      });

      await storageService.uploadStream(readStream, 'kyc/secure-object.pdf');
    });

    test('Requirement S.3: exists() returns false for malformed or unknown storage refs', async () => {
      expect(await storageService.exists('ftp://bad-schema.com/file')).toBe(false);
      expect(await storageService.exists('/uploads/../../traversal')).toBe(false);
    });
  });
});

