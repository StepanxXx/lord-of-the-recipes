import type { Request, Response, NextFunction } from 'express';
import { ObjectSchema } from 'joi';
import HttpError from '../helpers/HttpError.js';

export default function validateParams(schema: ObjectSchema) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.params, { abortEarly: false });
    if (error) {
      return next(new HttpError(400, error.details.map(d => d.message).join(', ')));
    }
    req.params = value;
    next();
  };
}
