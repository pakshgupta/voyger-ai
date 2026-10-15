import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { ConnectionStates, type Connection } from 'mongoose';
import { RedisService } from '../../common/redis/redis.service';

const startedAt = Date.now();

/**
 * For the hosting platform, not people: `/health` says the process is up,
 * `/health/ready` that it can reach its database and Redis. No auth, no
 * details beyond up/down.
 */
@ApiTags('Health')
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    private readonly redis: RedisService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Liveness: the process is running' })
  live() {
    return {
      status: 'ok',
      uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    };
  }

  @Get('ready')
  @ApiOperation({ summary: 'Readiness: MongoDB and Redis respond' })
  async ready() {
    const [mongo, redis] = await Promise.all([
      this.mongoOk(),
      this.redis.ping(),
    ]);
    const checks = {
      mongo: mongo ? 'ok' : 'down',
      redis: redis ? 'ok' : 'down',
    };

    if (!mongo || !redis) {
      throw new ServiceUnavailableException({ status: 'unavailable', checks });
    }

    return { status: 'ok', checks };
  }

  private async mongoOk() {
    try {
      if (
        this.connection.readyState !== ConnectionStates.connected ||
        !this.connection.db
      )
        return false;
      await this.connection.db.admin().ping();
      return true;
    } catch {
      return false;
    }
  }
}
