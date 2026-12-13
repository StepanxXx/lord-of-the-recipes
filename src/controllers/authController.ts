import type { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import prisma from '../config/prisma.js';
import {
  clearRefreshTokenCookie,
  REFRESH_TOKEN_NAME,
  setRefreshTokenCookie,
} from '../helpers/authCookies.js';
import HttpError from '../helpers/HttpError.js';
import { createSessionTokenPair, rotateSessionTokenPair } from '../services/authServices.js';

const REFRESH_TOKEN_TRANSPORT_HEADER = 'X-Refresh-Token-Transport';
const BODY_REFRESH_TOKEN_TRANSPORT = 'body';

const usesBodyRefreshTokenTransport = (req: Request): boolean =>
  req.get(REFRESH_TOKEN_TRANSPORT_HEADER)?.trim().toLowerCase() === BODY_REFRESH_TOKEN_TRANSPORT;

const prepareTokenResponse = (
  req: Request,
  res: Response,
  accessToken: string,
  refreshToken: string,
) => {
  if (usesBodyRefreshTokenTransport(req)) {
    clearRefreshTokenCookie(res);
    return { accessToken, refreshToken };
  }

  setRefreshTokenCookie(res, refreshToken);
  return { accessToken };
};

export const register = async (req: Request, res: Response) => {
  const { name, email, password } = req.body;

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });
  if (existingUser) {
    throw new HttpError(409, 'Email in use');
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const newUser = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
    },
  });

  const { accessToken, refreshToken } = await createSessionTokenPair(newUser.id);

  const tokenResponse = prepareTokenResponse(req, res, accessToken, refreshToken);

  res.status(201).json({
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      avatar: newUser.avatar,
    },
    ...tokenResponse,
  });
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({
    where: { email },
  });
  if (!user || !user.password) {
    throw new HttpError(401, 'Invalid credentials');
  }

  const isPasswordValid = await bcrypt.compare(password, user.password!);
  if (!isPasswordValid) {
    throw new HttpError(401, 'Invalid credentials');
  }

  const { accessToken, refreshToken } = await createSessionTokenPair(user.id);

  const tokenResponse = prepareTokenResponse(req, res, accessToken, refreshToken);

  res.status(200).json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
    },
    ...tokenResponse,
  });
};

export const refresh = async (req: Request, res: Response) => {
  const usesBodyTransport = usesBodyRefreshTokenTransport(req);
  const bodyRefreshToken =
    typeof req.body === 'object' && req.body !== null
      ? (req.body as { refreshToken?: unknown }).refreshToken
      : undefined;

  const refreshToken = usesBodyTransport ? bodyRefreshToken : req.cookies?.[REFRESH_TOKEN_NAME];

  if (typeof refreshToken !== 'string' || !refreshToken) {
    throw new HttpError(401, 'Refresh token not provided');
  }

  const { accessToken, refreshToken: nextRefreshToken } =
    await rotateSessionTokenPair(refreshToken);

  if (usesBodyTransport) {
    clearRefreshTokenCookie(res);
    res.status(200).json({ accessToken, refreshToken: nextRefreshToken });
    return;
  }

  setRefreshTokenCookie(res, nextRefreshToken);
  res.status(200).json({ accessToken });
};

export const logout = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Not authorized');
  }

  const { sub, sid } = req.user;

  await prisma.refreshToken.deleteMany({
    where: {
      id: sid,
      userId: sub,
    },
  });

  clearRefreshTokenCookie(res);

  res.status(204).end();
};

export const logoutAll = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, 'Not authorized');
  }

  const { sub } = req.user;

  await prisma.refreshToken.deleteMany({
    where: { userId: sub },
  });

  clearRefreshTokenCookie(res);

  res.status(204).end();
};
