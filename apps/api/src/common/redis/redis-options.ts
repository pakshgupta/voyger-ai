import type { ConfigService } from '@nestjs/config';
import type { RedisOptions } from 'ioredis';
import { isPlaceholder } from '../../config/env-value';

/**
 * Connection options for Redis, shared by the cache client and BullMQ.
 *
 * `REDIS_URL` (e.g. a managed `rediss://` URL from Upstash) wins when set;
 * otherwise `REDIS_HOST` / `REDIS_PORT` / `REDIS_PASSWORD` are used. A
 * `rediss://` URL turns TLS on.
 */
export function redisOptions(config: ConfigService): RedisOptions {
  const url = config.get<string>('REDIS_URL');

  if (!isPlaceholder(url)) {
    const parsed = new URL(url as string);

    return {
      host: parsed.hostname,
      port: parsed.port ? Number(parsed.port) : 6379,
      username: parsed.username
        ? decodeURIComponent(parsed.username)
        : undefined,
      password: parsed.password
        ? decodeURIComponent(parsed.password)
        : undefined,
      tls: parsed.protocol === 'rediss:' ? {} : undefined,
    };
  }

  const host = config.getOrThrow<string>('REDIS_HOST');
  const port = Number(config.getOrThrow<string>('REDIS_PORT'));

  if (!Number.isInteger(port) || port <= 0) {
    throw new Error('REDIS_PORT must be a valid port number.');
  }

  return { host, port, password: config.get<string>('REDIS_PASSWORD') };
}
