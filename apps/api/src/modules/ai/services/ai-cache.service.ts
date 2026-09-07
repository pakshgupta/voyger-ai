import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../../../common/redis/redis.service';

@Injectable()
export class AICacheService {
  private readonly logger = new Logger(AICacheService.name);

  constructor(private readonly redisService: RedisService) {}

  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.redisService.get(key);

      if (value === null) {
        return null;
      }

      const parsed: unknown = JSON.parse(value);

      return parsed as T;
    } catch (error) {
      this.logger.warn(`AI cache read failed for key "${key}".${error}`);

      return null;
    }
  }

  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    try {
      await this.redisService.set(key, JSON.stringify(value), ttlSeconds);
    } catch (error) {
      this.logger.warn(`AI cache write failed for key "${key}".${error}`);
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await this.redisService.delete(key);
    } catch (error) {
      this.logger.warn(`AI cache delete failed for key "${key}".${error}`);
    }
  }
}
