import 'dotenv/config';
import { defineConfig } from 'vitest/config';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (!testDatabaseUrl) {
  throw new Error('TEST_DATABASE_URL is required. Tests must never run against DATABASE_URL.');
}

const testDatabaseName = decodeURIComponent(new URL(testDatabaseUrl).pathname.slice(1));

if (!/(^|[-_])test($|[-_])/i.test(testDatabaseName)) {
  throw new Error(
    `Refusing to run tests against database "${testDatabaseName}": its name must contain "test" as a separate segment.`,
  );
}

export default defineConfig({
  test: {
    environment: 'node',
    fileParallelism: false,
    testTimeout: 15_000,
    env: {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      AUTH_RATE_LIMIT_MAX: '1000',
      REFRESH_RATE_LIMIT_MAX: '1000',
      DATABASE_URL: testDatabaseUrl,
    },
  },
});
