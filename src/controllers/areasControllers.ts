import type { Request, Response } from 'express';

import * as areasService from '../services/areasServices.js';

export const getAreas = async (_req: Request, res: Response) => {
  const areas = await areasService.getAreas();

  res.json(areas);
};
