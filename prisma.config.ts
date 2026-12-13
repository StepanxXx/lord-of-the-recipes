import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // fallback потрібен, щоб `prisma generate` працював без .env (npm install, CI)
    url:
      process.env.DATABASE_URL ?? 'postgresql://placeholder:placeholder@localhost:5433/placeholder',
  },
});
