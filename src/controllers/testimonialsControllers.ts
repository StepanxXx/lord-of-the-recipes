import type { Request, Response } from 'express';

import * as testimonialsService from '../services/testimonialsServices.js';

export const getTestimonials = async (_req: Request, res: Response) => {
  const testimonials = await testimonialsService.getTestimonials();

  res.json(testimonials);
};
