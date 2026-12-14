import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Types } from 'mongoose';

import { UserRole } from '../user/user.enums';
import { AuthService, REFRESH_GRACE_MS, type AuthTokens } from './auth.service';

describe('AuthService', () => {
  const userId = new Types.ObjectId();

  const makeUser = (passwordHash?: string) => ({
    _id: userId,
    email: 'a@b.com',
    role: UserRole.USER,
    passwordHash,
    toObject() {
      return { _id: userId, email: 'a@b.com', passwordHash };
    },
  });

  // In-memory session store standing in for SessionRepository.
  let sessions: Map<string, any>;
  let users: {
    findByEmailWithPassword: jest.Mock;
    findById: jest.Mock;
    updateById: jest.Mock;
    findByEmail: jest.Mock;
    create: jest.Mock;
  };
  let service: AuthService;

  beforeEach(() => {
    sessions = new Map();

    const sessionRepo = {
      create: jest.fn((data) => {
        const _id = new Types.ObjectId();
        const doc = { _id, status: 'active', ...data };
        sessions.set(_id.toString(), doc);
        return Promise.resolve(doc);
      }),
      findActiveById: jest.fn((id: string) => {
        const s = sessions.get(id);
        return Promise.resolve(s?.status === 'active' ? s : null);
      }),
      updateById: jest.fn((id: string, data) => {
        Object.assign(sessions.get(id), data);
        return Promise.resolve(sessions.get(id));
      }),
      // Compare-and-swap, like the conditional updateOne.
      rotate: jest.fn(
        (
          id: string,
          currentHash: string,
          nextHash: string,
          expiresAt: Date,
          now: Date,
        ) => {
          type Stored = { status: string; refreshTokenHash: string };
          const s = sessions.get(id) as Stored | undefined;
          if (!s || s.status !== 'active' || s.refreshTokenHash !== currentHash)
            return Promise.resolve(false);
          Object.assign(s, {
            refreshTokenHash: nextHash,
            previousRefreshTokenHash: currentHash,
            rotatedAt: now,
            expiresAt,
          });
          return Promise.resolve(true);
        },
      ),
      revokeById: jest.fn((id: string) => {
        const s = sessions.get(id);
        if (s) s.status = 'revoked';
        return Promise.resolve();
      }),
      revokeAllForUser: jest.fn(),
    };

    users = {
      findByEmailWithPassword: jest.fn(),
      findById: jest.fn().mockResolvedValue(makeUser()),
      updateById: jest.fn(),
      findByEmail: jest.fn(),
      create: jest.fn(),
    };

    const jwt = new JwtService({ secret: 'test-secret-test-secret' });

    service = new AuthService(
      users as any,
      sessionRepo as any,
      jwt,
      new ConfigService({}),
    );
  });

  it('logs in, returns no password hash, and issues rotating tokens', async () => {
    const hash = await bcrypt.hash('pw', 4);
    users.findByEmailWithPassword.mockResolvedValue(makeUser(hash));

    const { tokens, user } = await service.login(
      { email: 'a@b.com', password: 'pw' },
      {},
    );

    expect(user).not.toHaveProperty('passwordHash');
    expect(tokens.accessToken).toBeTruthy();
    expect(tokens.refreshToken).toContain('.');
  });

  it('rejects wrong password and unknown email with the same error', async () => {
    users.findByEmailWithPassword.mockResolvedValue(
      makeUser(await bcrypt.hash('pw', 4)),
    );
    await expect(
      service.login({ email: 'a@b.com', password: 'nope' }, {}),
    ).rejects.toThrow(UnauthorizedException);

    users.findByEmailWithPassword.mockResolvedValue(null);
    await expect(
      service.login({ email: 'x@b.com', password: 'pw' }, {}),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rotates the refresh token and revokes the session on reuse', async () => {
    users.findByEmailWithPassword.mockResolvedValue(
      makeUser(await bcrypt.hash('pw', 4)),
    );
    const { tokens } = await service.login(
      { email: 'a@b.com', password: 'pw' },
      {},
    );

    const rotated = await service.refresh(tokens.refreshToken);
    expect(rotated.refreshToken).not.toBe(tokens.refreshToken);

    // Replaying the old token after the grace window is treated as theft
    // and kills the session.
    const later = Date.now() + REFRESH_GRACE_MS + 1_000;
    jest.spyOn(Date, 'now').mockReturnValue(later);
    try {
      await expect(service.refresh(tokens.refreshToken)).rejects.toThrow(
        UnauthorizedException,
      );
      await expect(service.refresh(rotated.refreshToken)).rejects.toThrow(
        UnauthorizedException,
      );
    } finally {
      jest.restoreAllMocks();
    }
  });

  it('lets two tabs refresh at once without logging the user out', async () => {
    users.findByEmailWithPassword.mockResolvedValue(
      makeUser(await bcrypt.hash('pw', 4)),
    );
    const { tokens } = await service.login(
      { email: 'a@b.com', password: 'pw' },
      {},
    );

    const results = await Promise.allSettled([
      service.refresh(tokens.refreshToken),
      service.refresh(tokens.refreshToken),
    ]);

    // Exactly one rotation; the other tab is told to retry, not revoked.
    const won = results.filter(
      (r): r is PromiseFulfilledResult<AuthTokens> => r.status === 'fulfilled',
    );
    const lost = results.filter(
      (r): r is PromiseRejectedResult => r.status === 'rejected',
    );
    expect(won).toHaveLength(1);
    expect(lost).toHaveLength(1);
    expect(lost[0].reason).toBeInstanceOf(ConflictException);

    // A late straggler with the old token, inside the window: still a retry.
    await expect(service.refresh(tokens.refreshToken)).rejects.toThrow(
      ConflictException,
    );

    // The winner's token keeps working.
    const next: AuthTokens = won[0].value;
    await expect(service.refresh(next.refreshToken)).resolves.toBeTruthy();
  });

  it('rejects malformed refresh tokens and revoked sessions after logout', async () => {
    await expect(service.refresh(undefined)).rejects.toThrow(
      UnauthorizedException,
    );
    await expect(service.refresh('garbage')).rejects.toThrow(
      UnauthorizedException,
    );

    users.findByEmailWithPassword.mockResolvedValue(
      makeUser(await bcrypt.hash('pw', 4)),
    );
    const { tokens } = await service.login(
      { email: 'a@b.com', password: 'pw' },
      {},
    );
    await service.logout(tokens.refreshToken);
    await expect(service.refresh(tokens.refreshToken)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
