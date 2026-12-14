import { Router } from 'express';

import { getAreas } from '../controllers/areasControllers.js';
import ctrlWrapper from '../helpers/ctrlWrapper.js';

const areasRouter = Router();

areasRouter.get('/', ctrlWrapper(getAreas));

export default areasRouter;
