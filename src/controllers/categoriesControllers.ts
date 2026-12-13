import type { Request, Response } from 'express';

import * as categoriesService from '../services/categoriesServices.js';

export const getCategories = async (_req: Request, res: Response) => {
  const categories = await categoriesService.getCategories();

  res.json(categories);
};
