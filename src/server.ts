import 'dotenv/config';
import app from './app.js';
import prisma from './config/prisma.js';

const PORT = process.env.PORT || 3000;

try {
  await prisma.$connect();
  app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`API running on http://localhost:${PORT}`);
  });
} catch (error) {
  // eslint-disable-next-line no-console
  console.error('Database connection failed:', error);
  process.exit(1);
}
