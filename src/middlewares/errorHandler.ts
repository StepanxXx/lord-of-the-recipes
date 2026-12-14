import type { NextFunction, Request, Response } from 'express';
import HttpError from '../helpers/HttpError.js';

type AppError = Error & { status?: number };

export default function errorHandler(
  err: AppError,
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  const status = err.status ?? 500;

  if (status >= 500) {
    req.log.error(
      {
        err,
        requestId: req.id,
      },
      'Unhandled request error',
    );
  }

  const message = status < 500 || err instanceof HttpError ? err.message : 'Internal Server Error';

  res.status(status).json({ message });
}
