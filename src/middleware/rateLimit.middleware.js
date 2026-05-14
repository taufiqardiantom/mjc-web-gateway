const rateLimit = require('express-rate-limit');
const { incRateLimit } = require('../utils/stats');

const isDev = process.env.NODE_ENV !== 'production';

const onLimitReached = (_req, res) => {
  incRateLimit();
  res.status(429).json({ message: 'Terlalu banyak permintaan. Coba lagi nanti.' });
};

// Di development: skip semua rate limiting
const skipInDev = () => isDev;

/** Strict — untuk endpoint auth (brute force protection) */
const authLimiter = rateLimit({
  windowMs:         15 * 60 * 1000,
  max:              parseInt(process.env.RATE_AUTH_MAX)    || 100,
  standardHeaders:  true,
  legacyHeaders:    false,
  handler:          onLimitReached,
  skip: (req) => isDev || req.path === '/api/auth/me',
});

/** Normal — untuk semua API */
const apiLimiter = rateLimit({
  windowMs:        60 * 1000,
  max:             parseInt(process.env.RATE_API_MAX)     || 500,
  standardHeaders: true,
  legacyHeaders:   false,
  handler:         onLimitReached,
  skip:            skipInDev,
});

/** Longgar — untuk endpoint monitor/health */
const monitorLimiter = rateLimit({
  windowMs:        60 * 1000,
  max:             parseInt(process.env.RATE_MONITOR_MAX) || 120,
  standardHeaders: true,
  legacyHeaders:   false,
  handler:         onLimitReached,
  skip:            skipInDev,
});

module.exports = { authLimiter, apiLimiter, monitorLimiter };
