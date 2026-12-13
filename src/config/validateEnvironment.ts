import Joi from 'joi';

const optionalPositiveInteger = Joi.number().integer().positive().optional().allow('');

const environmentSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
  PORT: Joi.number().port().default(3000),
  LOG_LEVEL: Joi.string()
    .valid('fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent')
    .optional()
    .allow(''),
  FRONTEND_URL: Joi.string().trim().min(1).required(),
  DATABASE_URL: Joi.string()
    .uri({ scheme: ['postgresql', 'postgres'] })
    .required(),
  JWT_ACCESS_SECRET: Joi.string().min(32).required(),
  JWT_REFRESH_SECRET: Joi.string().min(32).required(),
  RATE_LIMIT_WINDOW_MS: optionalPositiveInteger,
  AUTH_RATE_LIMIT_MAX: optionalPositiveInteger,
  REFRESH_RATE_LIMIT_MAX: optionalPositiveInteger,
  CLOUDINARY_CLOUD_NAME: Joi.string().trim().min(1).required(),
  CLOUDINARY_API_KEY: Joi.string().trim().min(1).required(),
  CLOUDINARY_API_SECRET: Joi.string().trim().min(1).required(),
}).unknown(true);

export default function validateEnvironment(): void {
  const { error, value } = environmentSchema.validate(process.env, {
    abortEarly: false,
    convert: true,
  });

  if (error) {
    const fields = error.details.map(detail => detail.path.join('.')).join(', ');
    throw new Error(`Invalid environment configuration: ${fields}`);
  }

  if (value.JWT_ACCESS_SECRET === value.JWT_REFRESH_SECRET) {
    throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different');
  }
}
