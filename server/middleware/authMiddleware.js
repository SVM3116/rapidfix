const jwt = require('jsonwebtoken');
const User     = require('../models/User');
const Mechanic = require('../models/Mechanic');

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

    // 4. Look up the user in the correct collection based on role
    //    Our JWT payload is: { id, role, phone } (set in authController.generateToken)
    let account;

    if (decoded.role === 'mechanic') {
      account = await Mechanic.findById(decoded.id).select('-fcmToken');
    } else {
      account = await User.findById(decoded.id).select('-firebaseUID');
    }

    if (!account) {
      return res.status(401).json({ message: 'Not authorized — user not found' });
    }

    // 5. Attach decoded JWT info to req.user so controllers can use it
    //    We attach the decoded token data (id, _id, role, phone) — lightweight
    //    Controllers that need full profile should fetch from MongoDB themselves
    req.user = {
      id:    decoded.id,
      _id:   decoded.id,
      role:  decoded.role,
      phone: decoded.phone,
    };

    next(); // Proceed to the next middleware/controller
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Not authorized — token expired' });
    }
    return res.status(401).json({ message: 'Not authorized — invalid token' });
  }
};

// ─── Protect Refresh Route (Verify JWT with Expiry Grace Period) ─────────────
// Usage: router.post('/refresh', protectRefresh, refreshToken)
// Allows refreshing a token even if it expired recently (7-day grace period)
// while still strictly verifying cryptographic signature and valid user existence.

const protectRefresh = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized — no token provided' });
  }

  try {
    // Verify cryptographic signature, allowing expired tokens so they can be refreshed
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { ignoreExpiration: true });

    // Enforce grace period: allow refresh if expired within 7 days of token expiry
    const nowInSec = Math.floor(Date.now() / 1000);
    if (decoded.exp && (nowInSec - decoded.exp > 7 * 24 * 60 * 60)) {
      return res.status(401).json({ message: 'Session expired beyond refresh window — please log in again' });
    }

    let account;
    if (decoded.role === 'mechanic') {
      account = await Mechanic.findById(decoded.id).select('-fcmToken');
    } else {
      account = await User.findById(decoded.id).select('-firebaseUID');
    }

    if (!account) {
      return res.status(401).json({ message: 'Not authorized — user not found' });
    }

    req.user = {
      id:    decoded.id,
      _id:   decoded.id,
      role:  decoded.role,
      phone: decoded.phone,
    };

    next();
  } catch (error) {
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

module.exports = { protect, protectRefresh, authorize };
