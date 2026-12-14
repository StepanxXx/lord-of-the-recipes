import { z } from 'zod';

const requiredString = z.string({
  error: issue => (issue.input === undefined ? 'is required' : 'must be a string'),
});

export const registerSchema = z.strictObject({
  name: requiredString
    .trim()
    .min(2, 'must be at least 2 characters long')
    .max(50, 'must be at most 50 characters long'),
  email: requiredString.trim().toLowerCase().pipe(z.email('must be a valid email')),
  password: requiredString.min(6, 'must be at least 6 characters long'),
});

export const loginSchema = z.strictObject({
  email: requiredString.trim().toLowerCase().pipe(z.email('must be a valid email')),
  password: requiredString.min(1, 'is required'),
});
