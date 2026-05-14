const router = require('express').Router();
const http   = require('http');

const { getSnapshot }    = require('../utils/stats');
const { getCounters }    = require('../utils/loadBalancer');
const { getCacheStats }  = require('../middleware/cache.middleware');
const services           = require('../config/services');

function checkService(url) {
  return new Promise((resolve) => {
    const timeout = setTimeout(() => resolve({ status: 'timeout', url }), 3000);
    const req = http.get(`${url}/api/health`, (r) => {
      clearTimeout(timeout);
      let body = '';
      r.on('data', d => body += d);
      r.on('end', () => {
        try   { resolve({ status: r.statusCode < 400 ? 'ok' : 'error', url, ...JSON.parse(body) }); }
        catch { resolve({ status: r.statusCode < 400 ? 'ok' : 'error', url }); }
      });
    });
    req.on('error', () => { clearTimeout(timeout); resolve({ status: 'unreachable', url }); });
  });
}

// GET /api/gateway/health
router.get('/health', async (_req, res) => {
  const checks = await Promise.all(
    Object.entries(services).map(async ([name, svc]) => {
      const results = await Promise.all(svc.instances.map(url => checkService(url)));
      const anyOk   = results.some(r => r.status === 'ok');
      return { service: name, label: svc.name, status: anyOk ? 'ok' : 'down', instances: results };
    })
  );

  const allOk = checks.every(c => c.status === 'ok');
  res.status(allOk ? 200 : 503).json({
    gateway:  'ok',
    version:  process.env.npm_package_version || '2.0.0',
    services: checks,
  });
});

// GET /api/gateway/stats
router.get('/stats', (_req, res) => {
  res.json({
    ...getSnapshot(),
    loadBalancer: getCounters(),
    cache:        getCacheStats(),
    services:     Object.fromEntries(
      Object.entries(services).map(([k, v]) => [k, v.instances])
    ),
    node: {
      version: process.version,
      memory:  process.memoryUsage(),
    },
  });
});

module.exports = router;
