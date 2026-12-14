import { createHash, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { z } from 'zod';

import prisma from '../config/prisma.js';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_MS,
  REFRESH_TOKEN_TTL_SECONDS,
} from '../constants/auth.js';
import HttpError from '../helpers/HttpError.js';

export type AuthTokenType = 'access' | 'refresh';

export interface AuthTokenPayload extends jwt.JwtPayload {
  sub: string;
  sid: string;
  type: AuthTokenType;
  jti: string;
}

const authTokenPayloadSchema = z.strictObject({
  sub: z.string().trim().min(1),
  sid: z.string().trim().min(1),
  type: z.enum(['access', 'refresh']),
  jti: z.string().trim().min(1),
  iat: z.number().int(),
  exp: z.number().int(),
});

const ensureEnvVariableExists = (variableName: string): string => {
  const value = process.env[variableName];
  if (!value) {
    throw new Error(`${variableName} is not configured`);
  }
  return value;
};

const signSessionTokenPair = (userId: string, sessionId: string) => {
  const accessToken = jwt.sign(
    { sub: userId, sid: sessionId, type: 'access' },
    ensureEnvVariableExists('JWT_ACCESS_SECRET'),
    {
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      jwtid: randomUUID(),
    },
  );

  const refreshToken = jwt.sign(
    { sub: userId, sid: sessionId, type: 'refresh' },
    ensureEnvVariableExists('JWT_REFRESH_SECRET'),
    {
      expiresIn: REFRESH_TOKEN_TTL_SECONDS,
      jwtid: randomUUID(),
    },
  );

  return { accessToken, refreshToken };
};

export const hashRefreshToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');

export const createSessionTokenPair = async (userId: string) => {
  const sessionId = randomUUID();
  const tokens = signSessionTokenPair(userId, sessionId);

  await prisma.refreshToken.create({
    data: {
      id: sessionId,
      userId,
      tokenHash: hashRefreshToken(tokens.refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    },
  });

  return tokens;
};

const verifySessionToken = (
  token: string,
  expectedType: AuthTokenType,
  secretVariableName: 'JWT_ACCESS_SECRET' | 'JWT_REFRESH_SECRET',
): AuthTokenPayload => {
  const secret = ensureEnvVariableExists(secretVariableName);

  try {
    const payload = jwt.verify(token, secret);
    const result = authTokenPayloadSchema.safeParse(payload);

    if (!result.success || result.data.type !== expectedType) {
      throw new Error('Invalid token payload');
    }

    return result.data;
  } catch {
    throw new HttpError(401, `Invalid or expired ${expectedType} token`);
  }
};

export const verifyAccessToken = (token: string): AuthTokenPayload =>
  verifySessionToken(token, 'access', 'JWT_ACCESS_SECRET');

export const verifyRefreshToken = (token: string): AuthTokenPayload =>
  verifySessionToken(token, 'refresh', 'JWT_REFRESH_SECRET');

export const rotateSessionTokenPair = async (rawRefreshToken: string) => {
  const payload = verifyRefreshToken(rawRefreshToken);
  const tokens = signSessionTokenPair(payload.sub, payload.sid);
  const now = new Date();

  const { count } = await prisma.refreshToken.updateMany({
    where: {
      id: payload.sid,
      userId: payload.sub,
      tokenHash: hashRefreshToken(rawRefreshToken),
      expiresAt: { gt: now },
    },
    data: {
      tokenHash: hashRefreshToken(tokens.refreshToken),
      expiresAt: new Date(now.getTime() + REFRESH_TOKEN_TTL_MS),
    },
  });

  if (count !== 1) {
    throw new HttpError(401, 'Invalid or expired refresh token');
  }

  return tokens;
};
