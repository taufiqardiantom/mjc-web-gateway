module.exports = {
  port:           process.env.PORT           || 3000,
  jwtSecret:      process.env.JWT_SECRET     || 'mjc4dmin',
  authBackendUrl: process.env.AUTH_BACKEND_URL  || 'http://localhost:3001',
  hrisBackendUrl: process.env.HRIS_BACKEND_URL  || 'http://localhost:3010',
  mjcBackendUrl:  process.env.MARKETING_BACKEND_URL   || 'http://localhost:3020',
  frontendUrl:    process.env.FRONTEND_URL    || 'http://localhost:5173',
};
