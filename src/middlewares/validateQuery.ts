import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import HttpError from '../helpers/HttpError.js';
import formatZodError from '../helpers/formatZodError.js';

// Express 5 makes req.query a read-only getter, so the parsed query goes to res.locals.
export default function validateQuery(schema: ZodType) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return next(new HttpError(400, formatZodError(result.error)));
    }
    res.locals.query = result.data;
    next();
  };
}
