import fs from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import swaggerUi from 'swagger-ui-express';
import HttpError from '../helpers/HttpError.js';

const SWAGGER_PATH = path.join(process.cwd(), 'docs', 'swagger.json');

export default function swaggerDocs(): RequestHandler[] {
  try {
    const swaggerDoc = JSON.parse(fs.readFileSync(SWAGGER_PATH, 'utf8'));
    return [...swaggerUi.serve, swaggerUi.setup(swaggerDoc)];
  } catch {
    return [
      (_req: Request, _res: Response, next: NextFunction) =>
        next(new HttpError(500, "Can't load swagger docs")),
    ];
  }
}
