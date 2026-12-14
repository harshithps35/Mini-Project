require('dotenv').config();
const app = require('./src/app');
const logger = require('./src/utils/logger');
const { runExpiryCheck } = require('./src/jobs/expiryCheck');
const { runFreshnessCheck } = require('./src/jobs/freshnessCheck');

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  logger.info(`=======================================================`);
  logger.info(`Karnataka Land Marketplace API Server running on port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
  logger.info(`Health check: http://localhost:${PORT}/health`);
  logger.info(`=======================================================`);
});

// Run nightly checks periodically (every 12 hours)
setInterval(() => {
  runExpiryCheck().catch((err) => logger.error('Expiry check error: ' + err.message));
  runFreshnessCheck().catch((err) => logger.error('Freshness check error: ' + err.message));
}, 12 * 60 * 60 * 1000);

process.on('SIGTERM', () => {
  logger.info('SIGTERM received. Shutting down gracefully.');
  server.close(() => {
    logger.info('Process terminated.');
  });
});
