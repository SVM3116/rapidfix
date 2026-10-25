const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ─── Local Storage Configuration ──────────────────────────────────────────────
// Files are stored in server/uploads/ during development
// NOTE: At deployment (Day 52), this will be replaced with Firebase Storage upload
// server/uploads/ is excluded from Git via .gitignore

const uploadDir = path.resolve(__dirname, '../uploads');

// Create uploads directory if it doesn't exist
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer disk storage: defines where and how to name uploaded files
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir); // Save all uploads to server/uploads/
  },
  filename: (req, file, cb) => {
    // Generate unique filename: fieldname-userId-timestamp.ext
    // e.g., aadhaar-64a3b2c1-1723456789012.jpg
    const userId = req.user ? (req.user.id || req.user._id) : 'unknown';
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${file.fieldname}-${userId}-${Date.now()}${ext}`;
    cb(null, uniqueName);
  },
});

// ─── File Filter: Images & PDFs ───────────────────────────────────────────────
const imageFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp|pdf/;
  const isValidMime = allowedTypes.test(file.mimetype) || file.mimetype === 'application/pdf';
  const isValidExt = allowedTypes.test(path.extname(file.originalname).toLowerCase());

  if (isValidMime && isValidExt) {
    cb(null, true); // Accept file
  } else {
    cb(new Error('Only image files (JPEG, JPG, PNG, WebP) and PDFs are allowed'), false);
  }
};

// ─── Upload Instances ─────────────────────────────────────────────────────────

// Single file upload (e.g., profile photo)
const uploadSingle = (fieldName) =>
  multer({
    storage,
    fileFilter: imageFilter,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  }).single(fieldName);

// Multiple fields upload (e.g., mechanic registration — Aadhaar, Driving Licence, Workshop, Toolkit, Police)
const uploadMechanicDocs = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB per file
}).fields([
  { name: 'aadhaar', maxCount: 1 },
  { name: 'drivingLicence', maxCount: 1 },
  { name: 'vehicleRC', maxCount: 1 },
  { name: 'workshopPhoto', maxCount: 1 },
  { name: 'toolkitPhoto', maxCount: 1 },
  { name: 'policeCertificate', maxCount: 1 },
]);

// ─── File Filter: Breakdown Issue Media (Images, Videos, Audio Notes) ──────
const requestMediaFilter = (req, file, cb) => {
  const allowedExts = /jpeg|jpg|png|webp|heic|mp4|webm|mov|mkv|mp3|wav|ogg|m4a|aac/;
  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
  const isValidExt = allowedExts.test(ext);

  // Validate mime type prefixes
  const isImage = file.mimetype.startsWith('image/');
  const isVideo = file.mimetype.startsWith('video/');
  const isAudio = file.mimetype.startsWith('audio/') || file.mimetype === 'video/webm';

  if (isValidExt || isImage || isVideo || isAudio) {
    cb(null, true);
  } else {
    cb(new Error('Only image, video, and audio files are allowed for breakdown reports'), false);
  }
};

// Breakdown issue media upload: accepts images, video, audio up to 25MB
const uploadRequestMedia = multer({
  storage,
  fileFilter: requestMediaFilter,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB max
});

module.exports = { uploadSingle, uploadMechanicDocs, uploadRequestMedia };
