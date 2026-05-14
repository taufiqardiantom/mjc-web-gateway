const { incResponse, addLatency } = require('../utils/stats');

let reqCounter = 0;

function loggerMiddleware(req, res, next) {
  const reqId    = `GW-${(++reqCounter).toString().padStart(6, '0')}`;
  const start    = Date.now();
  const ip       = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket?.remoteAddress || '-';

  req._reqId = reqId;

  res.setHeader('X-Request-Id', reqId);

  res.on('finish', () => {
    const ms = Date.now() - start;
    addLatency(ms);
    incResponse(res.statusCode);

    const ts    = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const color = res.statusCode >= 500 ? '\x1b[31m' : res.statusCode >= 400 ? '\x1b[33m' : '\x1b[32m';
    const reset = '\x1b[0m';

    console.log(
      `${color}[${ts}] ${reqId} ${req.method} ${req.path} → ${res.statusCode} (${ms}ms) IP:${ip}${reset}`
    );
  });

  next();
}

module.exports = loggerMiddleware;
