import fs from 'node:fs/promises';
import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import HttpError from '../helpers/HttpError.js';

export default async function handleUploadErrors(
  err: Error,
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  if (req.file) {
    await fs.unlink(req.file.path).catch(() => {});
  }
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large' : err.message;
    return next(new HttpError(400, message));
  }
  next(err);
}
