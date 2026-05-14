const NodeCache = require('node-cache');
const { incCacheHit, incCacheMiss } = require('../utils/stats');

const cache = new NodeCache({ useClones: false });

/**
 * In-memory GET cache middleware.
 * @param {number} ttlSeconds  — TTL dalam detik
 * @param {string[]} skipPrefixes — path prefix yang di-skip
 */
function cacheMiddleware(ttlSeconds = 30, skipPrefixes = []) {
  return (req, res, next) => {
    // Hanya cache GET
    if (req.method !== 'GET') return next();

    // Skip jika path cocok
    if (skipPrefixes.some(p => req.path.startsWith(p))) return next();

    const key = `${req.path}|${JSON.stringify(req.query)}|${req.headers['x-user-id'] || ''}`;
    const hit = cache.get(key);

    if (hit !== undefined) {
      incCacheHit();
      res.setHeader('X-Cache', 'HIT');
      res.setHeader('X-Cache-TTL', cache.getTtl(key) - Date.now());
      return res.json(hit);
    }

    // Override res.json agar menyimpan response ke cache
    incCacheMiss();
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        cache.set(key, body, ttlSeconds);
      }
      res.setHeader('X-Cache', 'MISS');
      return originalJson(body);
    };

    next();
  };
}

/** Invalidate semua cache (gunakan saat ada mutasi data) */
function clearCache() { cache.flushAll(); }

/** Stats untuk monitor */
function getCacheStats() {
  return { keys: cache.keys().length, ...cache.getStats() };
}

module.exports = { cacheMiddleware, clearCache, getCacheStats };
