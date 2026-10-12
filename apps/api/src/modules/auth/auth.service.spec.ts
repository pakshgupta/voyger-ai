import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Types } from 'mongoose';

import { UserRole } from '../user/user.enums';
import { AuthService } from './auth.service';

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

    // Replaying the old token is treated as theft and kills the session.
    await expect(service.refresh(tokens.refreshToken)).rejects.toThrow(
      UnauthorizedException,
    );
    await expect(service.refresh(rotated.refreshToken)).rejects.toThrow(
      UnauthorizedException,
    );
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
