import { Injectable } from '@nestjs/common';
import { AI_RATE_LIMIT_CONFIG } from '../constants/ai-rate-limit.config';
import { AIRateLimitError } from '../errors/ai-rate-limit.error';

interface UserRateLimitState {
  count: number;
  windowStartedAt: number;
}

@Injectable()
export class AIRateLimitService {
  private readonly users = new Map<string, UserRateLimitState>();

  private concurrentRequests = 0;

  checkUserLimit(userId: string): void {
    const now = Date.now();
    const existing = this.users.get(userId);
    if (!existing) {
      this.users.set(userId, {
        count: 1,
        windowStartedAt: now,
      });
      return;
    }

    const windowExpired =
      now - existing.windowStartedAt >= AI_RATE_LIMIT_CONFIG.windowMs;
    if (windowExpired) {
      this.users.set(userId, {
        count: 1,
        windowStartedAt: now,
      });
      return;
    }

    if (existing.count >= AI_RATE_LIMIT_CONFIG.maxRequestsPerWindow) {
      throw new AIRateLimitError(
        'You have reached the AI request limit. Please try again shortly.',
      );
    }
    existing.count += 1;
  }

  acquireConcurrencySlot(): void {
    if (this.concurrentRequests >= AI_RATE_LIMIT_CONFIG.maxConcurrentRequests) {
      throw new AIRateLimitError(
        'Voyager AI is currently busy. Please try again shortly.',
      );
    }
    this.concurrentRequests += 1;
  }
  releaseConcurrencySlot(): void {
    if (this.concurrentRequests > 0) {
      this.concurrentRequests -= 1;
    }
  }

  getStatus() {
    return {
      concurrentRequests: this.concurrentRequests,
      maxConcurrentRequests: AI_RATE_LIMIT_CONFIG.maxConcurrentRequests,
    };
  }
}
