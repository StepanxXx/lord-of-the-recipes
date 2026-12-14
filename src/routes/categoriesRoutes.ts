import { Router } from 'express';

import { getCategories } from '../controllers/categoriesControllers.js';
import ctrlWrapper from '../helpers/ctrlWrapper.js';

const categoriesRouter = Router();

categoriesRouter.get('/', ctrlWrapper(getCategories));

export default categoriesRouter;
