import type { NextFunction, Request, Response } from 'express';
import type { ObjectSchema } from 'joi';
import HttpError from '../helpers/HttpError.js';

export default function validateBody(schema: ObjectSchema) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false });
    if (error) {
      return next(new HttpError(400, error.details.map(d => d.message).join(', ')));
    }
    req.body = value;
    next();
  };
}
