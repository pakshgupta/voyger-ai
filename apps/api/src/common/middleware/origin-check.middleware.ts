import { ForbiddenException } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const AUTH_COOKIES = ['voyager_at', 'voyager_rt'];

function originFromReferer(referer?: string) {
  if (!referer) return undefined;
  try {
    return new URL(referer).origin;
  } catch {
    return undefined;
  }
}

/**
 * CSRF defence for cookie authentication: state-changing requests that carry
 * auth cookies must come from an allowed origin.
 */
export function originCheck(allowedOrigins: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (SAFE_METHODS.has(req.method)) return next();

    const cookies = req.cookies as Record<string, string> | undefined;
    const usesCookieAuth = AUTH_COOKIES.some((name) => cookies?.[name]);
    if (!usesCookieAuth) return next();

    const origin = req.get('origin') ?? originFromReferer(req.get('referer'));

    if (!origin || !allowedOrigins.includes(origin)) {
      return next(new ForbiddenException('Origin not allowed'));
    }

    next();
  };
}
