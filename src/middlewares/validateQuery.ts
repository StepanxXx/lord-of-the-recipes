import type { ObjectSchema } from 'joi';
import HttpError from '../helpers/HttpError.js';
import type { Request, Response, NextFunction } from 'express';

export default function validateQuery(schema: ObjectSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.query, { abortEarly: false });
    if (error) {
      return next(new HttpError(400, error.details.map(d => d.message).join(', ')));
    }
    res.locals.query = value;
    next();
  };
}
