require('dotenv').config();
const express                   = require('express');
const cors                      = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');

const cfg            = require('./config');
const { getTarget }  = require('./utils/loadBalancer');
const { incRequest } = require('./utils/stats');
const authMW         = require('./middleware/auth.middleware');
const logger         = require('./middleware/logger.middleware');
const { authLimiter, apiLimiter, monitorLimiter } = require('./middleware/rateLimit.middleware');
const { cacheMiddleware }  = require('./middleware/cache.middleware');
const monitorRoutes         = require('./routes/monitor.routes');

const app = express();

// ── CORS ──────────────────────────────────────────────────────────────────────
app.use(cors({
  origin: cfg.frontendUrl,
  credentials: true,
}));

// ── Request Logger ────────────────────────────────────────────────────────────
app.use(logger);

// ── API Versioning — strip /v1 prefix transparently ──────────────────────────
// /api/v1/auth/login → /api/auth/login
app.use((req, _res, next) => {
  if (req.url.startsWith('/api/v1/')) {
    req.url = '/api/' + req.url.slice('/api/v1/'.length);
  }
  next();
});

// ── Global rate limit ─────────────────────────────────────────────────────────
app.use('/api', apiLimiter);

// ── Proxy factory (load-balanced) ─────────────────────────────────────────────
// pathRewrite: Express strips the mount prefix from req.url before reaching the proxy.
// Pass pathRewrite fn to prepend it back so the backend sees the full sub-path.
// e.g. app.use('/api/menus', makeProxy('auth', p => '/menus' + p))
//   → /api/menus/flat stripped to /flat → pathRewrite → /menus/flat → auth backend
function makeProxy(serviceName, pathRewrite) {
  return createProxyMiddleware({
    router: () => getTarget(serviceName),
    changeOrigin: true,
    ...(pathRewrite && { pathRewrite }),
    on: {
      proxyReq(proxyReq, req) {
        if (req._reqId) proxyReq.setHeader('X-Request-Id', req._reqId);
      },
      error(err, _req, res) {
        const { incProxyError } = require('./utils/stats');
        incProxyError();
        console.error(`[Gateway] proxy error → ${serviceName}:`, err.message);
        if (!res.headersSent) {
          res.status(502).json({ message: 'Backend service tidak dapat dihubungi', service: serviceName });
        }
      },
    },
  });
}

// ── Health (public — no auth) ─────────────────────────────────────────────────
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'gateway' }));

// ── Monitor (internal — no auth) ─────────────────────────────────────────────
app.use('/api/gateway', monitorLimiter, monitorRoutes);

// ── Auth routes (no JWT required, strict rate limit) ─────────────────────────
// POST /api/auth/login, POST /api/auth/register, POST /api/auth/refresh
app.use('/api/auth', authLimiter, (req, _res, next) => {
  incRequest('auth');
  next();
}, makeProxy('auth'));

// ── Protected: Auth Service — user/role/menu management ──────────────────────
const authSvcInc = (req, _res, next) => { incRequest('auth'); next(); };
app.use('/api/menus', authMW, authSvcInc, makeProxy('auth', p => '/menus' + p));
app.use('/api/users', authMW, authSvcInc, makeProxy('auth', p => '/users' + p));
app.use('/api/roles', authMW, authSvcInc, makeProxy('auth', p => '/roles' + p));

// ── Personalia struktur organisasi (→ HRIS backend) ──────────────────────────
// Harus SEBELUM route /api/personalia catch-all → HRIS (Express first-match)
const hrisSvcInc = (req, _res, next) => { incRequest('hris'); next(); };
app.use('/api/personalia/struktur/jabatan',    authMW, hrisSvcInc, makeProxy('hris', p => '/struktur/jabatan' + p));
app.use('/api/personalia/struktur/departemen', authMW, hrisSvcInc, makeProxy('hris', p => '/struktur/departemen' + p));
app.use('/api/personalia/struktur/bagian',     authMW, hrisSvcInc, makeProxy('hris', p => '/struktur/bagian' + p));

// ── Protected: HRIS ───────────────────────────────────────────────────────────
const hrisCache = cacheMiddleware(60, ['/api/personalia/kpi/dashboard']);
app.use('/api/personalia', authMW, hrisCache, (req, _res, next) => { incRequest('hris'); next(); }, makeProxy('hris'));
app.use('/api/absensi',    authMW, hrisCache, (req, _res, next) => { incRequest('hris'); next(); }, makeProxy('hris'));
app.use('/api/penggajian', authMW,            (req, _res, next) => { incRequest('hris'); next(); }, makeProxy('hris'));
app.use('/api/rekrutmen',  authMW,            (req, _res, next) => { incRequest('hris'); next(); }, makeProxy('hris'));

// ── Protected: MJC Marketing (semua route lain) ───────────────────────────────
const mjcCache = cacheMiddleware(30, ['/api/support', '/api/marketing', '/api/logs']);
app.use('/api', authMW, mjcCache, (req, _res, next) => { incRequest('mjc'); next(); }, makeProxy('mjc'));

// ── 404 ───────────────────────────────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ message: 'Route tidak ditemukan di gateway' }));

module.exports = app;
