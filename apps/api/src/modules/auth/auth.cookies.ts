import type { CookieOptions, Request, Response } from 'express';

export const ACCESS_COOKIE = 'voyager_at';
export const REFRESH_COOKIE = 'voyager_rt';

/** The refresh cookie is only sent to the auth routes. */
export const REFRESH_COOKIE_PATH = '/api/v1/auth';

const isProduction = () => process.env.NODE_ENV === 'production';

/*
 * The web app proxies /api/* to this server, so cookies are first-party to the
 * web domain. SameSite=Lax therefore works and avoids third-party-cookie
 * blocking; Origin checking (see origin-check.middleware) covers CSRF.
 */
function baseOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: isProduction(),
    sameSite: 'lax',
  };
}

export function setAuthCookies(
  res: Response,
  tokens: {
    accessToken: string;
    accessMaxAgeMs: number;
    refreshToken: string;
    refreshMaxAgeMs: number;
  },
) {
  res.cookie(ACCESS_COOKIE, tokens.accessToken, {
    ...baseOptions(),
    path: '/',
    maxAge: tokens.accessMaxAgeMs,
  });

  res.cookie(REFRESH_COOKIE, tokens.refreshToken, {
    ...baseOptions(),
    path: REFRESH_COOKIE_PATH,
    maxAge: tokens.refreshMaxAgeMs,
  });
}

export function clearAuthCookies(res: Response) {
  res.clearCookie(ACCESS_COOKIE, { ...baseOptions(), path: '/' });
  res.clearCookie(REFRESH_COOKIE, {
    ...baseOptions(),
    path: REFRESH_COOKIE_PATH,
  });
}

export function readCookie(req: Request, name: string): string | undefined {
  const cookies = req.cookies as Record<string, string> | undefined;
  return cookies?.[name];
}
