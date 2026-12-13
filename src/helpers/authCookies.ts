import type { CookieOptions, Response } from 'express';

import { REFRESH_TOKEN_TTL_MS } from '../constants/auth.js';

export const REFRESH_TOKEN_NAME = 'refreshToken';
const REFRESH_TOKEN_COOKIE_PATH = '/api/auth';

const getRefreshTokenCookieBaseOptions = (): CookieOptions => {
  const isProduction = process.env.NODE_ENV === 'production';

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: REFRESH_TOKEN_COOKIE_PATH,
  };
};

export const setRefreshTokenCookie = (res: Response, refreshToken: string): void => {
  res.cookie(REFRESH_TOKEN_NAME, refreshToken, {
    ...getRefreshTokenCookieBaseOptions(),
    maxAge: REFRESH_TOKEN_TTL_MS,
  });
};

export const clearRefreshTokenCookie = (res: Response): void => {
  res.clearCookie(REFRESH_TOKEN_NAME, getRefreshTokenCookieBaseOptions());
};
