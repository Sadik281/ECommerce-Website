const jwt = require('jsonwebtoken');
const pool = require('../db');

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  const parts = authHeader ? authHeader.split(' ') : [];
  const bearerToken = parts.length === 2 && parts[0] === 'Bearer' ? parts[1] : null;
  const cookieToken = req.cookies && req.cookies.auth;
  const token = bearerToken || cookieToken;
  if (!token) {
    return res.status(401).json({ message: 'Login required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
}

function requireRole(...allowedRoles) {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Login required' });
    }
    try {
      const [rows] = await pool.execute(
        'SELECT role FROM users WHERE id=?',
        [req.user.id]
      );
      if (!rows.length) {
        return res.status(403).json({ message: 'Not allowed' });
      }
      req.user.role = rows[0].role;
      if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ message: 'Not allowed' });
      }
      next();
    } catch (err) {
      console.error('Role lookup error:', err.message);
      return res.status(500).json({ message: 'Internal server error.' });
    }
  };
}

// Keep verifyToken as a compatibility alias for existing route files.
const verifyToken = requireAuth;

module.exports = { requireAuth, verifyToken, requireRole };
