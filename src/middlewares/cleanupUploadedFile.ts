import fs from 'node:fs/promises';
import type { NextFunction, Request, Response } from 'express';

const removeTemporaryFile = async (filePath: string): Promise<void> => {
  try {
    await fs.unlink(filePath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return;
    }

    const code = (error as NodeJS.ErrnoException).code ?? 'UNKNOWN';
    process.stderr.write(`Temporary upload cleanup failed (${code})\n`);
  }
};

export default function cleanupUploadedFile(req: Request, res: Response, next: NextFunction) {
  const filePath = req.file?.path;
  if (!filePath) {
    return next();
  }

  let cleanupStarted = false;
  const cleanup = () => {
    if (cleanupStarted) {
      return;
    }

    cleanupStarted = true;
    void removeTemporaryFile(filePath);
  };

  res.once('finish', cleanup);
  res.once('close', cleanup);
  next();
}
