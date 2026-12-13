import pino from 'pino';

const isProduction = process.env.NODE_ENV === 'production';

const REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'res.headers["set-cookie"]',
  'headers.authorization',
  'headers.cookie',
  'headers["set-cookie"]',
  'authorization',
  'cookie',
  '["set-cookie"]',
  'password',
  'accessToken',
  'refreshToken',
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  'CLOUDINARY_API_SECRET',
  'DATABASE_URL',
  '*.authorization',
  '*.cookie',
  '*["set-cookie"]',
  '*.password',
  '*.accessToken',
  '*.refreshToken',
  '*.JWT_ACCESS_SECRET',
  '*.JWT_REFRESH_SECRET',
  '*.CLOUDINARY_API_SECRET',
  '*.DATABASE_URL',
  '*.*.authorization',
  '*.*.cookie',
  '*.*["set-cookie"]',
  '*.*.password',
  '*.*.accessToken',
  '*.*.refreshToken',
  '*.*.JWT_ACCESS_SECRET',
  '*.*.JWT_REFRESH_SECRET',
  '*.*.CLOUDINARY_API_SECRET',
  '*.*.DATABASE_URL',
];

const level = process.env.LOG_LEVEL?.trim() || (isProduction ? 'info' : 'debug');

const logger = pino({
  level,
  redact: {
    paths: REDACT_PATHS,
    censor: '[REDACTED]',
  },
  ...(!isProduction && {
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'SYS:standard',
        ignore: 'pid,hostname',
      },
    },
  }),
});

export default logger;
