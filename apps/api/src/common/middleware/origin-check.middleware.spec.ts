import { ForbiddenException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { parseAllowedOrigins } from './allowed-origins';
import { originCheck } from './origin-check.middleware';

function run(
  allowed: string[],
  req: {
    method?: string;
    cookies?: Record<string, string>;
    origin?: string;
    referer?: string;
  },
) {
  const next = jest.fn();
  const headers: Record<string, string | undefined> = {
    origin: req.origin,
    referer: req.referer,
  };

  originCheck(allowed)(
    {
      method: req.method ?? 'POST',
      cookies: req.cookies,
      get: (name: string) => headers[name],
    } as unknown as Request,
    {} as Response,
    next,
  );

  return next;
}

const cookie = { voyager_at: 'token' };

describe('parseAllowedOrigins', () => {
  it('normalises trailing slashes, spaces, paths and duplicates', () => {
    expect(parseAllowedOrigins('http://localhost:3000/ ')).toEqual([
      'http://localhost:3000',
    ]);
    expect(
      parseAllowedOrigins(
        'https://app.voyager.com/, http://localhost:3000/x ,https://app.voyager.com',
      ),
    ).toEqual(['https://app.voyager.com', 'http://localhost:3000']);
  });

  it('defaults to the local web app when unset or blank', () => {
    expect(parseAllowedOrigins(undefined)).toEqual(['http://localhost:3000']);
    expect(parseAllowedOrigins('  ')).toEqual(['http://localhost:3000']);
  });

  it('keeps unparseable entries (minus slashes) instead of dropping them', () => {
    expect(parseAllowedOrigins('not a url/')).toEqual(['not a url']);
  });
});

describe('originCheck', () => {
  const allowed = parseAllowedOrigins('http://localhost:3000/');

  it('lets a write with cookies through from an allowed origin', () => {
    const next = run(allowed, {
      cookies: cookie,
      origin: 'http://localhost:3000',
    });

    expect(next).toHaveBeenCalledWith();
  });

  it('blocks a write with cookies from another origin or with none', () => {
    for (const origin of ['https://evil.example', undefined]) {
      const next = run(allowed, { cookies: cookie, origin });

      expect(next).toHaveBeenCalledWith(expect.any(ForbiddenException));
    }
  });

  it('falls back to the Referer when there is no Origin', () => {
    const next = run(allowed, {
      cookies: cookie,
      referer: 'http://localhost:3000/plan',
    });

    expect(next).toHaveBeenCalledWith();
  });

  it('does not apply to reads or to requests without auth cookies', () => {
    expect(
      run(allowed, {
        method: 'GET',
        cookies: cookie,
        origin: 'https://evil.example',
      }),
    ).toHaveBeenCalledWith();
    expect(
      run(allowed, { cookies: {}, origin: 'https://evil.example' }),
    ).toHaveBeenCalledWith();
  });
});
