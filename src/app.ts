import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';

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

const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL }));
app.use(express.json());

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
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
