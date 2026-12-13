import type { Request, Response } from 'express';

import * as ingredientsService from '../services/ingredientsServices.js';

export const getIngredients = async (_req: Request, res: Response) => {
  const ingredients = await ingredientsService.getIngredients();

  res.json(ingredients);
};
