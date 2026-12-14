import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import HttpError from '../helpers/HttpError.js';
import formatZodError from '../helpers/formatZodError.js';

export default function validateBody(schema: ZodType) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(new HttpError(400, formatZodError(result.error)));
    }
    req.body = result.data;
    next();
  };
}
