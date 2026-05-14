require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const app  = require('./src/app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`[Gateway] running on http://localhost:${PORT}`);
  console.log(`  Auth Service      → ${process.env.AUTH_BACKEND_URL || 'http://localhost:3001'}`);
  console.log(`  Marketing Backend → ${process.env.MJC_BACKEND_URL  || 'http://localhost:3020'}`);
  console.log(`  HRIS Backend      → ${process.env.HRIS_BACKEND_URL || 'http://localhost:3010'}`);
});
