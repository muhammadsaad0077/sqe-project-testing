const config = require('./config');
const connectDB = require('./config/db');
const app = require('./app');

(async () => {
  if (!config.jwtSecret) throw new Error('JWT_SECRET is not set. Copy .env.example to .env and set it.');
  await connectDB();
  app.listen(config.port, () => console.log(`ExamPro API (${config.env}) listening on port ${config.port}`));
})().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
