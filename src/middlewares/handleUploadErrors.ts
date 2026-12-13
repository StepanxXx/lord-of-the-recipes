import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import HttpError from '../helpers/HttpError.js';

export default function handleUploadErrors(
  err: Error,
  _req: Request,
  _res: Response,
  next: NextFunction,
) {
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large' : err.message;
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    return next(new HttpError(status, message));
  }
  next(err);
}
