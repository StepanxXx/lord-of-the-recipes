import 'dotenv/config';
import logger from './config/logger.js';
import validateEnvironment from './config/validateEnvironment.js';

const FORCE_SHUTDOWN_TIMEOUT_MS = 10_000;

try {
  validateEnvironment();

  const [{ default: app }, { default: prisma }] = await Promise.all([
    import('./app.js'),
    import('./config/prisma.js'),
  ]);

  const PORT = process.env.PORT || 3000;
  await prisma.$connect();

  const server = app.listen(PORT, () => {
    logger.info({ port: PORT }, 'API server started');
  });

  let isShuttingDown = false;

  const shutdown = (signal: NodeJS.Signals) => {
    if (isShuttingDown) {
      return;
    }
    isShuttingDown = true;

    logger.info({ signal }, 'Shutting down server');

    const forceShutdownTimer = setTimeout(() => {
      logger.fatal({ signal }, 'Graceful shutdown timed out');
      server.closeAllConnections();
      process.exit(1);
    }, FORCE_SHUTDOWN_TIMEOUT_MS);
    forceShutdownTimer.unref();

    server.close(async closeError => {
      clearTimeout(forceShutdownTimer);

      if (closeError) {
        logger.error({ err: closeError }, 'Error closing HTTP server');
      }

      try {
        await prisma.$disconnect();
        logger.info('Server closed gracefully');
        process.exit(closeError ? 1 : 0);
      } catch (disconnectError) {
        logger.error({ err: disconnectError }, 'Error disconnecting Prisma client');
        process.exit(1);
      }
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
} catch (error) {
  logger.fatal({ err: error }, 'Database connection failed');
  process.exit(1);
}
