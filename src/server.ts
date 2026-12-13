import 'dotenv/config';
import app from './app.js';
import logger from './config/logger.js';
import prisma from './config/prisma.js';

const PORT = process.env.PORT || 3000;

try {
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

    server.close(async closeError => {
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
