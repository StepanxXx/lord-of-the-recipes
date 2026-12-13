import { createHash, randomUUID } from 'node:crypto';
import Joi from 'joi';
import jwt from 'jsonwebtoken';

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

const authTokenPayloadSchema = Joi.object<AuthTokenPayload>({
  sub: Joi.string().trim().required(),
  sid: Joi.string().trim().required(),
  type: Joi.string().valid('access', 'refresh').required(),
  jti: Joi.string().trim().required(),
  iat: Joi.number().integer().required(),
  exp: Joi.number().integer().required(),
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
    const { error, value } = authTokenPayloadSchema.validate(payload, { convert: false });

    if (error || value.type !== expectedType) {
      throw new Error('Invalid token payload');
    }

    return value;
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
