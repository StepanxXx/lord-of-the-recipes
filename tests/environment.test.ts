import { afterEach, describe, expect, it } from 'vitest';
import validateEnvironment from '../src/config/validateEnvironment.js';

const ORIGINAL_ENV = { ...process.env };

const VALID_BASE_ENV: Record<string, string> = {
  NODE_ENV: 'production',
  PORT: '3000',
  FRONTEND_URL: 'https://example.github.io',
  DATABASE_URL: 'postgresql://user:pass@localhost:5433/foodies',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
  CLOUDINARY_CLOUD_NAME: 'demo-cloud',
  CLOUDINARY_API_KEY: 'demo-key',
  CLOUDINARY_API_SECRET: 'demo-secret',
};

const replaceProcessEnv = (nextEnv: Record<string, string>) => {
  for (const key of Object.keys(process.env)) {
    delete process.env[key];
  }
  Object.assign(process.env, nextEnv);
};

describe('validateEnvironment', () => {
  afterEach(() => {
    replaceProcessEnv(ORIGINAL_ENV as Record<string, string>);
  });

  it('passes for a complete valid environment configuration', () => {
    replaceProcessEnv(VALID_BASE_ENV);
    expect(() => validateEnvironment()).not.toThrow();
  });

  it('throws when required variables are missing', () => {
    replaceProcessEnv({ NODE_ENV: 'production' });
    expect(() => validateEnvironment()).toThrow(/Invalid environment configuration/);
  });

  it('throws when JWT secrets are shorter than 32 characters', () => {
    replaceProcessEnv({ ...VALID_BASE_ENV, JWT_ACCESS_SECRET: 'too-short' });
    expect(() => validateEnvironment()).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('throws when JWT access and refresh secrets are identical', () => {
    replaceProcessEnv({ ...VALID_BASE_ENV, JWT_REFRESH_SECRET: VALID_BASE_ENV.JWT_ACCESS_SECRET });
    expect(() => validateEnvironment()).toThrow(
      'JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different',
    );
  });
});
