import { Injectable, Logger } from '@nestjs/common';

import { Redis } from 'ioredis';

@Injectable()
export class AICacheService {
  private readonly logger = new Logger(AICacheService.name);
  private readonly redis: Redis;

  constructor() {
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) {
      throw new Error('REDIS_URL is not configured.');
    }
    this.redis = new Redis(redisUrl);
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.redis.get(key);
      if (!value) {
        return null;
      }

      return JSON.parse(value) as T;
    } catch (error) {
      this.logger.warn(`AI cache read failed for key ${key}. because ${error}`);
      return null;
    }
  }

  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    try {
      await this.redis.set(
        key,

        JSON.stringify(value),

        'EX',

        ttlSeconds,
      );
    } catch (error) {
      this.logger.warn(
        `AI cache write failed for key ${key}. because ${error}`,
      );
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await this.redis.del(key);
    } catch (error) {
      this.logger.warn(
        `AI cache delete failed for key ${key}. because ${error}`,
      );
    }
  }
}
