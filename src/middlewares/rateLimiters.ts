import { rateLimit } from 'express-rate-limit';

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

const createRateLimiter = (limit: number) =>
  rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    statusCode: 429,
    message: { message: 'Too many requests' },
  });

export const authRateLimiter = createRateLimiter(10);
export const refreshRateLimiter = createRateLimiter(30);
