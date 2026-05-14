/**
 * Service Registry — daftarkan semua microservice beserta instance-nya.
 * Tambah URL di array `instances` untuk mengaktifkan load balancing.
 *
 * Contoh scale-out:
 *   instances: ['http://localhost:3020', 'http://localhost:3021']
 */
module.exports = {
  auth: {
    name:      'Auth Service',
    instances: (process.env.AUTH_BACKEND_URLS || process.env.AUTH_BACKEND_URL || 'http://localhost:3001').split(','),
  },
  mjc: {
    name:      'MJC Backend (Marketing)',
    instances: (process.env.MJC_BACKEND_URLS  || process.env.MJC_BACKEND_URL  || 'http://localhost:3020').split(','),
  },
  hris: {
    name:      'HRIS Backend',
    instances: (process.env.HRIS_BACKEND_URLS || process.env.HRIS_BACKEND_URL || 'http://localhost:3010').split(','),
  },
};
