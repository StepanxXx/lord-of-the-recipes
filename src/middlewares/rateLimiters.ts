import { rateLimit } from 'express-rate-limit';

const DEFAULT_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const DEFAULT_AUTH_RATE_LIMIT_MAX = 10;
const DEFAULT_REFRESH_RATE_LIMIT_MAX = 30;

const getDevEnvPositiveInt = (envName: string, fallback: number): number => {
  if (process.env.NODE_ENV === 'production') {
    return fallback;
  }

  const rawValue = process.env[envName]?.trim();
  if (!rawValue) {
    return fallback;
  }

  const parsed = Number(rawValue);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const createRateLimiter = (limitEnvName: string, defaultLimit: number) =>
  rateLimit({
    windowMs: getDevEnvPositiveInt('RATE_LIMIT_WINDOW_MS', DEFAULT_RATE_LIMIT_WINDOW_MS),
    limit: () => getDevEnvPositiveInt(limitEnvName, defaultLimit),
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    statusCode: 429,
    message: { message: 'Too many requests' },
  });

export const authRateLimiter = createRateLimiter(
  'AUTH_RATE_LIMIT_MAX',
  DEFAULT_AUTH_RATE_LIMIT_MAX,
);
export const refreshRateLimiter = createRateLimiter(
  'REFRESH_RATE_LIMIT_MAX',
  DEFAULT_REFRESH_RATE_LIMIT_MAX,
);
