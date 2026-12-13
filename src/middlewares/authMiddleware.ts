import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../config/prisma.js';
import HttpError from '../helpers/HttpError.js';

export interface AuthPayload extends jwt.JwtPayload {
  sub: string;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthPayload;
  }
}

const authMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new HttpError(401, 'Token not provided'));
    return;
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    next(new HttpError(401, 'Token not provided'));
    return;
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as AuthPayload;
    if (!decoded.sub) {
      next(new HttpError(401, 'Invalid token payload'));
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: { id: true, token: true },
    });
    if (!user || user.token !== token) {
      next(new HttpError(401, 'Not authorized'));
      return;
    }

    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
};

export default authMiddleware;
