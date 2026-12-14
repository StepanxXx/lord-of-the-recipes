import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import HttpError from '../helpers/HttpError.js';
import formatZodError from '../helpers/formatZodError.js';

export default function validateParams(schema: ZodType<Record<string, string>>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      return next(new HttpError(400, formatZodError(result.error)));
    }
    req.params = result.data;
    next();
  };
}
