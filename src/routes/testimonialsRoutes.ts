import { Router } from 'express';

import { getTestimonials } from '../controllers/testimonialsControllers.js';
import ctrlWrapper from '../helpers/ctrlWrapper.js';

const testimonialsRouter = Router();

testimonialsRouter.get('/', ctrlWrapper(getTestimonials));

export default testimonialsRouter;
