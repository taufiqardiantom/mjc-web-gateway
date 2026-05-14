const jwt  = require('jsonwebtoken');
const cfg  = require('../config');

/**
 * Validates JWT from Authorization header.
 * Injects req.user and X-User-* headers for downstream backends.
 */
function authMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token tidak ditemukan' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, cfg.jwtSecret);
    req.user = decoded;

    // Inject user info headers so backends can trust without re-decoding
    req.headers['x-user-id']       = String(decoded.id       ?? '');
    req.headers['x-user-username'] = String(decoded.username ?? '');
    req.headers['x-user-role']     = String(decoded.role     ?? '');
    // Mark as gateway-verified so backends can optionally skip re-validation
    req.headers['x-gateway-verified'] = '1';

    next();
  } catch (err) {
    const expired = err.name === 'TokenExpiredError';
    return res.status(401).json({
      message: expired ? 'Token sudah kadaluarsa, silakan login ulang' : 'Token tidak valid',
    });
  }
}

module.exports = authMiddleware;
