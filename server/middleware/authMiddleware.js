const jwt = require('jsonwebtoken');
const User = require('../models/User');

// ─── Protect Route (Verify JWT) ───────────────────────────────────────────────
// Usage: router.get('/profile', protect, handler)
// Reads: Authorization: Bearer <token> from request header

const protect = async (req, res, next) => {
  let token;

  // 1. Check if Authorization header exists and starts with "Bearer"
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1]; // Extract the token part
  }

  // 2. If no token found, reject immediately
  if (!token) {
    return res.status(401).json({ message: 'Not authorized — no token provided' });
  }

  try {
    // 3. Verify the token signature and expiry using our JWT_SECRET
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 4. Attach the user to req (minus the password) so controllers can access req.user
    req.user = await User.findById(decoded.userId).select('-password');

    if (!req.user) {
      return res.status(401).json({ message: 'Not authorized — user not found' });
    }

    next(); // Proceed to the next middleware/controller
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Not authorized — token expired' });
    }
    return res.status(401).json({ message: 'Not authorized — invalid token' });
  }
};

// ─── Role Authorization ───────────────────────────────────────────────────────
// Usage: router.get('/admin-only', protect, authorize('admin'), handler)
// Must be used AFTER protect middleware (needs req.user to be set)

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied — role '${req.user.role}' is not allowed to access this route`,
      });
    }
    next();
  };
};

module.exports = { protect, authorize };
