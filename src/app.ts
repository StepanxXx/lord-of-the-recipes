import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import cookieParser from 'cookie-parser';
import HttpError from './helpers/HttpError.js';

import swaggerSpec from './config/swagger.js';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import usersRoutes from './routes/usersRoutes.js';
import categoriesRoutes from './routes/categoriesRoutes.js';
import areasRoutes from './routes/areasRoutes.js';
import ingredientsRoutes from './routes/ingredientsRoutes.js';
import testimonialsRoutes from './routes/testimonialsRoutes.js';
import recipesRoutes from './routes/recipesRoutes.js';
import notFound from './middlewares/notFound.js';
import errorHandler from './middlewares/errorHandler.js';
import httpLogger from './middlewares/httpLogger.js';

const allowedOrigins = new Set(
  (process.env.FRONTEND_URL ?? '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean),
);

const app = express();

app.disable('x-powered-by');
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}
app.use(httpLogger);

app.use(
  cors({
    origin(origin, callback) {
      if (origin === undefined) {
        return callback(null, false);
      }

      if (allowedOrigins.has(origin)) {
        return callback(null, true);
      }

      return callback(new HttpError(403, 'Origin not allowed'));
    },
    methods: ['GET', 'HEAD', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
    maxAge: 86400,
  }),
);
app.use(
  '/api/docs',
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        upgradeInsecureRequests: null,
      },
    },
  }),
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec),
);

app.use(helmet());
app.use(express.json());
app.use(cookieParser());

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/areas', areasRoutes);
app.use('/api/ingredients', ingredientsRoutes);
app.use('/api/testimonials', testimonialsRoutes);
app.use('/api/recipes', recipesRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
