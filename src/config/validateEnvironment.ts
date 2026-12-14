import { z } from 'zod';

const optionalPositiveInteger = z
  .union([z.literal(''), z.coerce.number().int().positive()])
  .optional();
const requiredText = z.string().trim().min(1);

const environmentSchema = z.looseObject({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(0).max(65535).default(3000),
  LOG_LEVEL: z
    .union([z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']), z.literal('')])
    .optional(),
  FRONTEND_URL: requiredText,
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  RATE_LIMIT_WINDOW_MS: optionalPositiveInteger,
  AUTH_RATE_LIMIT_MAX: optionalPositiveInteger,
  REFRESH_RATE_LIMIT_MAX: optionalPositiveInteger,
  CLOUDINARY_CLOUD_NAME: requiredText,
  CLOUDINARY_API_KEY: requiredText,
  CLOUDINARY_API_SECRET: requiredText,
});

export default function validateEnvironment(): void {
  const result = environmentSchema.safeParse(process.env);

  if (!result.success) {
    const fields = [...new Set(result.error.issues.map(issue => issue.path.join('.')))].join(', ');
    throw new Error(`Invalid environment configuration: ${fields}`);
  }

  if (result.data.JWT_ACCESS_SECRET === result.data.JWT_REFRESH_SECRET) {
    throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different');
  }
}
