import { Router } from 'express';

import { getIngredients } from '../controllers/ingredientsControllers.js';
import ctrlWrapper from '../helpers/ctrlWrapper.js';

const ingredientsRouter = Router();

ingredientsRouter.get('/', ctrlWrapper(getIngredients));

export default ingredientsRouter;
