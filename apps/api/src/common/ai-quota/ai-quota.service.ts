import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import { UserRole, UserStatus } from 'src/modules/user/user.enums';
import type { User } from 'src/modules/user/user.model';
import type { AiDailyUsage } from './ai-daily-usage.model';

/** Until subscriptions exist, every account gets this many AI uses. */
const DEFAULT_FREE_USES = 3;
/**
 * All non-admin AI uses in a day, across every account: a ceiling on what
 * throwaway sign-ups can cost.
 */
const DEFAULT_DAILY_LIMIT = 150;

export const AI_QUOTA_EXHAUSTED = 'AI_QUOTA_EXHAUSTED';
export const AI_DAILY_LIMIT_REACHED = 'AI_DAILY_LIMIT_REACHED';

export interface AiUsage {
  /** Admins: no limit. */
  unlimited: boolean;
  limit: number;
  used: number;
  remaining: number;
}

/** What a consume took, to give back if the AI work fails on our side. */
export interface AiCharge {
  userId: string;
  /** Admin uses aren't counted, so there's nothing to give back. */
  counted: boolean;
  day: string;
}

const today = () => new Date().toISOString().slice(0, 10);

const isDuplicateKey = (error: unknown) =>
  (error as { code?: number })?.code === 11000;

/**
 * Free AI uses per account, counted in MongoDB so the limit holds across
 * restarts and instances. Every check-and-count is one atomic update: firing
 * ten requests at once can't squeeze out a fourth use.
 */
@Injectable()
export class AiQuotaService {
  private readonly logger = new Logger(AiQuotaService.name);

  constructor(
    @InjectModel('User') private readonly userModel: Model<User>,
    @InjectModel('AiDailyUsage')
    private readonly dailyModel: Model<AiDailyUsage>,
    private readonly config: ConfigService,
  ) {}

  private get freeUses(): number {
    return this.number('AI_FREE_USES', DEFAULT_FREE_USES);
  }

  private get dailyLimit(): number {
    return this.number('AI_DAILY_LIMIT', DEFAULT_DAILY_LIMIT);
  }

  private number(key: string, fallback: number): number {
    const value = Number(this.config.get<string>(key));
    return Number.isInteger(value) && value >= 0 ? value : fallback;
  }

  /** The account's role and use count, straight from the database. */
  private async account(userId: string) {
    const user = Types.ObjectId.isValid(userId)
      ? await this.userModel
          .findOne({ _id: userId, isDeleted: false })
          .select('role status aiUsesConsumed')
          .lean<Pick<User, 'role' | 'status' | 'aiUsesConsumed'>>()
      : null;

    if (!user) throw new UnauthorizedException();
    if (
      user.status === UserStatus.SUSPENDED ||
      user.status === UserStatus.DELETED
    ) {
      throw new ForbiddenException('This account is not active.');
    }
    return user;
  }

  async usage(userId: string): Promise<AiUsage> {
    const user = await this.account(userId);
    const limit = this.freeUses;

    if (user.role === UserRole.ADMIN) {
      return { unlimited: true, limit, used: 0, remaining: limit };
    }
    const used = Math.min(user.aiUsesConsumed ?? 0, limit);
    return { unlimited: false, limit, used, remaining: limit - used };
  }

  /**
   * Takes one AI use, or refuses with 402 (the account's free uses are gone)
   * or 503 (today's shared budget is spent). The role is read from the
   * database, not the token, so a demoted admin is counted at once.
   */
  async consume(userId: string): Promise<AiCharge> {
    const user = await this.account(userId);
    const day = today();

    if (user.role === UserRole.ADMIN) {
      return { userId, counted: false, day };
    }

    const limit = this.freeUses;
    const taken = await this.userModel.updateOne(
      { _id: userId, aiUsesConsumed: { $lt: limit } },
      { $inc: { aiUsesConsumed: 1 } },
    );
    if (taken.modifiedCount === 0) {
      throw new HttpException(
        {
          code: AI_QUOTA_EXHAUSTED,
          message: `You've used your ${limit} free AI requests. Paid plans are coming soon.`,
          limit,
        },
        HttpStatus.PAYMENT_REQUIRED,
      );
    }

    try {
      // Upsert with a cap: once the day's count reaches the limit the
      // filter misses, the insert collides on the date, and we stop.
      await this.dailyModel.updateOne(
        { day, count: { $lt: this.dailyLimit } },
        { $inc: { count: 1 } },
        { upsert: true },
      );
    } catch (error) {
      await this.giveBack(userId);
      if (isDuplicateKey(error)) {
        this.logger.warn(`Daily AI limit reached (${this.dailyLimit})`);
        throw new HttpException(
          {
            code: AI_DAILY_LIMIT_REACHED,
            message:
              "Voyager's AI has reached today's limit. Please try again tomorrow.",
          },
          HttpStatus.SERVICE_UNAVAILABLE,
        );
      }
      throw error;
    }

    return { userId, counted: true, day };
  }

  /** Gives a use back when the AI work failed on our side, not theirs. */
  async refund(charge: AiCharge): Promise<void> {
    if (!charge.counted) return;
    try {
      await Promise.all([
        this.giveBack(charge.userId),
        this.dailyModel.updateOne(
          { day: charge.day, count: { $gt: 0 } },
          { $inc: { count: -1 } },
        ),
      ]);
    } catch (error) {
      this.logger.warn(`AI use refund failed: ${String(error)}`);
    }
  }

  /**
   * Gives a use back for AI work that failed after the request that paid for
   * it had returned (a background planning run). Admins weren't counted.
   */
  async refundUse(userId: string): Promise<void> {
    const user = await this.account(userId).catch(() => null);
    if (!user || user.role === UserRole.ADMIN) return;
    await this.refund({ userId, counted: true, day: today() });
  }

  private giveBack(userId: string) {
    return this.userModel.updateOne(
      { _id: userId, aiUsesConsumed: { $gt: 0 } },
      { $inc: { aiUsesConsumed: -1 } },
    );
  }
}
