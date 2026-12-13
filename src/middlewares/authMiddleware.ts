import type { Request, Response, NextFunction } from 'express';
import prisma from '../config/prisma.js';
import HttpError from '../helpers/HttpError.js';
import { verifyAccessToken, type AuthTokenPayload } from '../services/authServices.js';

export type AuthPayload = AuthTokenPayload;

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthPayload;
  }
}

const authMiddleware = async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new HttpError(401, 'Token not provided'));
    return;
  }

  const parts = authHeader.split(' ');
  const token = parts.length === 2 ? parts[1] : undefined;
  if (!token) {
    next(new HttpError(401, 'Token not provided'));
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    const { sub, sid } = payload;

    const session = await prisma.refreshToken.findFirst({
      where: {
        id: sid,
        userId: sub,
        expiresAt: { gt: new Date() },
      },
      select: { id: true },
    });

    if (!session) {
      next(new HttpError(401, 'Not authorized'));
      return;
    }

    req.user = payload;
    next();
  } catch (error) {
    next(error);
  }
};

export default authMiddleware;
