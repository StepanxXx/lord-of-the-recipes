import { Router } from 'express';

import {
  addFavRecipe,
  addRecipe,
  getFavRecipeIds,
  getFavRecipes,
  getOwnRecipes,
  getPopularRecipes,
  getRecipeById,
  getRecipes,
  removeFromFavRecipes,
  deleteRecipe,
} from '../controllers/recipesControllers.js';
import ctrlWrapper from '../helpers/ctrlWrapper.js';
import validateQuery from '../middlewares/validateQuery.js';
import authMiddleware from '../middlewares/authMiddleware.js';
import { paginationSchema } from '../helpers/pagination.js';
import validateBody from '../middlewares/validateBody.js';
import { upload } from '../middlewares/uploadMiddleware.js';
import handleUploadErrors from '../middlewares/handleUploadErrors.js';
import cleanupUploadedFile from '../middlewares/cleanupUploadedFile.js';
import {
  createRecipeSchema,
  favoriteIdsQuerySchema,
  recipesQuerySchema,
} from '../validators/recipesValidator.js';

const recipesRouter = Router();

recipesRouter.get('/', validateQuery(recipesQuerySchema), ctrlWrapper(getRecipes));

recipesRouter.post(
  '/',
  authMiddleware,
  upload.single('thumb'),
  cleanupUploadedFile,
  validateBody(createRecipeSchema),
  ctrlWrapper(addRecipe),
  handleUploadErrors,
);

recipesRouter.get('/popular', ctrlWrapper(getPopularRecipes));

recipesRouter.get(
  '/favorites',
  authMiddleware,
  validateQuery(paginationSchema),
  ctrlWrapper(getFavRecipes),
);

recipesRouter.get(
  '/favorites/ids',
  authMiddleware,
  validateQuery(favoriteIdsQuerySchema),
  ctrlWrapper(getFavRecipeIds),
);

recipesRouter.get(
  '/own',
  authMiddleware,
  validateQuery(paginationSchema),
  ctrlWrapper(getOwnRecipes),
);

recipesRouter.get('/:id', ctrlWrapper(getRecipeById));

recipesRouter.delete('/:id', authMiddleware, ctrlWrapper(deleteRecipe));

recipesRouter.post('/:id/favorites', authMiddleware, ctrlWrapper(addFavRecipe));

recipesRouter.delete('/:id/favorites', authMiddleware, ctrlWrapper(removeFromFavRecipes));

export default recipesRouter;
