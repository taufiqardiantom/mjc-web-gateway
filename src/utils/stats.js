const startTime = Date.now();

const stats = {
  requests: { total: 0, auth: 0, mjc: 0, hris: 0, cached: 0 },
  responses: { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 },
  errors:    { proxy: 0, auth: 0, rateLimit: 0 },
  cache:     { hits: 0, misses: 0 },
  latency:   { total: 0, count: 0 },
};

function incRequest(service) {
  stats.requests.total++;
  if (service) stats.requests[service] = (stats.requests[service] || 0) + 1;
}

function incResponse(statusCode) {
  const bucket = `${Math.floor(statusCode / 100)}xx`;
  stats.responses[bucket] = (stats.responses[bucket] || 0) + 1;
}

function incCacheHit()  { stats.cache.hits++;   stats.requests.cached++; }
function incCacheMiss() { stats.cache.misses++;  }
function incProxyError(){ stats.errors.proxy++;  }
function incAuthError() { stats.errors.auth++;   }
function incRateLimit() { stats.errors.rateLimit++; }

function addLatency(ms) {
  stats.latency.total += ms;
  stats.latency.count++;
}

function getSnapshot() {
  const upMs = Date.now() - startTime;
  const avgLatency = stats.latency.count
    ? Math.round(stats.latency.total / stats.latency.count)
    : 0;
  const cacheHitRate = (stats.cache.hits + stats.cache.misses) > 0
    ? ((stats.cache.hits / (stats.cache.hits + stats.cache.misses)) * 100).toFixed(1) + '%'
    : 'N/A';

  return {
    uptime:       `${Math.floor(upMs / 3600000)}h ${Math.floor((upMs % 3600000) / 60000)}m`,
    uptimeMs:     upMs,
    requests:     stats.requests,
    responses:    stats.responses,
    errors:       stats.errors,
    cache:        { ...stats.cache, hitRate: cacheHitRate },
    avgLatencyMs: avgLatency,
  };
}

module.exports = { incRequest, incResponse, incCacheHit, incCacheMiss, incProxyError, incAuthError, incRateLimit, addLatency, getSnapshot };
