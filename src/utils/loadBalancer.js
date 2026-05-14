const services = require('../config/services');

const counters = {};

/**
 * Round-robin load balancer.
 * @param {'auth'|'mjc'|'hris'} serviceName
 * @returns {string} target URL
 */
function getTarget(serviceName) {
  const svc = services[serviceName];
  if (!svc) throw new Error(`Unknown service: ${serviceName}`);

  if (!counters[serviceName]) counters[serviceName] = 0;
  const { instances } = svc;
  const target = instances[counters[serviceName] % instances.length];
  counters[serviceName]++;
  return target;
}

/** Returns current load distribution for monitoring */
function getCounters() {
  return { ...counters };
}

module.exports = { getTarget, getCounters };
