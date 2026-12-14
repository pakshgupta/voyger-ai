import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import ms, { type StringValue } from 'ms';
import { Types } from 'mongoose';
import { SessionStatus } from 'src/models/session/session.enums';

import { AuthProvider, UserRole, UserStatus } from '../user/user.enums';
import { UserRepository } from '../user/user.repository';
import { LoginInput } from './schema/login.schema';
import { RegisterInput } from './schema/register.schema';
import { SessionRepository } from './session/session.repository';

export interface RequestMeta {
  ipAddress?: string;
  userAgent?: string;
}

export interface AuthTokens {
  accessToken: string;
  accessMaxAgeMs: number;
  refreshToken: string;
  refreshMaxAgeMs: number;
}

interface TokenSubject {
  _id: Types.ObjectId;
  email: string;
  role: UserRole;
}

/** Suspended and deleted accounts can't sign in or keep a session. */
function assertActive(user: { status?: string | null; isDeleted?: boolean }) {
  if (
    user.isDeleted ||
    user.status === UserStatus.SUSPENDED ||
    user.status === UserStatus.DELETED
  ) {
    throw new UnauthorizedException('This account is not active.');
  }
}

// Used so unknown emails cost the same bcrypt time as wrong passwords.
const DUMMY_HASH = bcrypt.hashSync('voyager-dummy-password', 10);

const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

function sameHash(expected: string, actual: string) {
  const a = Buffer.from(expected);
  const b = Buffer.from(actual);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * How long the token a rotation replaced still earns "retry" (409) instead of
 * a revoke: long enough for a parallel tab's request to land.
 */
export const REFRESH_GRACE_MS = 30_000;

export const REFRESH_RACE_MESSAGE =
  'This session was just refreshed by another request. Retry.';

@Injectable()
export class AuthService {
  private readonly accessTtl: StringValue;
  private readonly accessTtlMs: number;
  private readonly refreshTtlMs: number;

  constructor(
    private readonly userRepository: UserRepository,
    private readonly sessionRepository: SessionRepository,
    private readonly jwtService: JwtService,
    config: ConfigService,
  ) {
    this.accessTtl = (config.get<string>('ACCESS_TOKEN_TTL') ??
      '15m') as StringValue;
    this.accessTtlMs = ms(this.accessTtl);
    this.refreshTtlMs = ms(
      (config.get<string>('REFRESH_TOKEN_TTL') ?? '30d') as StringValue,
    );
  }

  async register(payload: RegisterInput, meta: RequestMeta) {
    const existingUser = await this.userRepository.findByEmail(payload.email);

    if (existingUser) {
      throw new BadRequestException('Email already exists');
    }

    const passwordHash = await bcrypt.hash(payload.password, 10);

    const user = await this.userRepository.create({
      email: payload.email,
      passwordHash,
      provider: AuthProvider.EMAIL,
      role: UserRole.USER,
      status: UserStatus.PENDING,
      emailVerified: false,
    });

    return {
      tokens: await this.startSession(user, meta),
      user: this.sanitizeUser(user),
    };
  }

  async login(payload: LoginInput, meta: RequestMeta) {
    const user = await this.userRepository.findByEmailWithPassword(
      payload.email,
    );

    const validPassword = await bcrypt.compare(
      payload.password,
      user?.passwordHash ?? DUMMY_HASH,
    );

    if (!user || !user.passwordHash || !validPassword) {
      throw new UnauthorizedException('Invalid email or password');
    }
    assertActive(user);

    await this.userRepository.updateById(user._id.toString(), {
      lastLoginAt: new Date(),
    });

    return {
      tokens: await this.startSession(user, meta),
      user: this.sanitizeUser(user),
    };
  }

  /**
   * Rotates the refresh token, once per token:
   * - the current secret wins a compare-and-swap on its hash, so two
   *   refreshes with the same token can't both succeed;
   * - the secret just replaced, within REFRESH_GRACE_MS, is a second tab that
   *   lost that race: 409, the client retries with the cookies the winner got;
   * - any other secret on a live session is reuse, and the session is revoked.
   * If a thief and the owner refresh at the same instant, the loser gets the
   * 409; when it comes back after the grace window, the session is revoked.
   */
  async refresh(refreshToken: string | undefined): Promise<AuthTokens> {
    const [sessionId, secret] = (refreshToken ?? '').split('.');

    if (!sessionId || !secret || !Types.ObjectId.isValid(sessionId)) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const session = await this.sessionRepository.findActiveById(sessionId);

    if (!session) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const presented = hashToken(secret);
    const now = new Date(Date.now());

    if (!sameHash(session.refreshTokenHash, presented)) {
      const justRotated =
        !!session.previousRefreshTokenHash &&
        sameHash(session.previousRefreshTokenHash, presented) &&
        !!session.rotatedAt &&
        now.getTime() - session.rotatedAt.getTime() <= REFRESH_GRACE_MS;

      if (justRotated) throw new ConflictException(REFRESH_RACE_MESSAGE);

      await this.sessionRepository.revokeById(sessionId);
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.userRepository.findById(session.userId.toString());

    if (!user) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    try {
      assertActive(user);
    } catch (error) {
      // A blocked account loses its sessions, not just this one request.
      await this.sessionRepository.revokeById(sessionId);
      throw error;
    }

    const newSecret = randomBytes(48).toString('base64url');

    const won = await this.sessionRepository.rotate(
      sessionId,
      presented,
      hashToken(newSecret),
      new Date(now.getTime() + this.refreshTtlMs),
      now,
    );

    // Another request with this same token rotated it first.
    if (!won) throw new ConflictException(REFRESH_RACE_MESSAGE);

    return this.buildTokens(user, `${sessionId}.${newSecret}`);
  }

  async logout(refreshToken: string | undefined) {
    const sessionId = (refreshToken ?? '').split('.')[0];

    if (sessionId && Types.ObjectId.isValid(sessionId)) {
      await this.sessionRepository.revokeById(sessionId);
    }
  }

  async logoutAll(userId: string) {
    await this.sessionRepository.revokeAllForUser(userId);
  }

  private async startSession(
    user: TokenSubject,
    meta: RequestMeta,
  ): Promise<AuthTokens> {
    const secret = randomBytes(48).toString('base64url');

    const session = await this.sessionRepository.create({
      userId: user._id,
      refreshTokenHash: hashToken(secret),
      status: SessionStatus.ACTIVE,
      expiresAt: new Date(Date.now() + this.refreshTtlMs),
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
    });

    return this.buildTokens(user, `${session._id.toString()}.${secret}`);
  }

  private buildTokens(user: TokenSubject, refreshToken: string): AuthTokens {
    const accessToken = this.jwtService.sign(
      { sub: user._id.toString(), email: user.email, role: user.role },
      { expiresIn: this.accessTtl },
    );

    return {
      accessToken,
      accessMaxAgeMs: this.accessTtlMs,
      refreshToken,
      refreshMaxAgeMs: this.refreshTtlMs,
    };
  }

  private sanitizeUser(user: { toObject: () => Record<string, unknown> }) {
    const { passwordHash: _passwordHash, ...safeUser } = user.toObject();
    return safeUser;
  }
}
