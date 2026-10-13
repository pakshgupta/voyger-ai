import type { ConfigService } from '@nestjs/config';
import { redisOptions } from './redis-options';

const config = (values: Record<string, string | undefined>) =>
  ({
    get: (key: string) => values[key],
    getOrThrow: (key: string) => {
      if (values[key] === undefined) throw new Error(`${key} missing`);

      return values[key];
    },
  }) as unknown as ConfigService;

describe('redisOptions', () => {
  it('uses host, port and password when there is no URL', () => {
    expect(
      redisOptions(
        config({
          REDIS_HOST: 'localhost',
          REDIS_PORT: '6379',
          REDIS_PASSWORD: 'pw',
        }),
      ),
    ).toEqual({ host: 'localhost', port: 6379, password: 'pw' });
  });

  it('parses a managed rediss:// URL and turns TLS on', () => {
    expect(
      redisOptions(
        config({
          REDIS_URL: 'rediss://default:p%40ss@wired-insect.upstash.io:6380',
          REDIS_HOST: 'localhost',
          REDIS_PORT: '6379',
        }),
      ),
    ).toEqual({
      host: 'wired-insect.upstash.io',
      port: 6380,
      username: 'default',
      password: 'p@ss',
      tls: {},
    });
  });

  it('defaults the port, and does not use TLS for redis://', () => {
    const options = redisOptions(
      config({ REDIS_URL: 'redis://cache.internal' }),
    );

    expect(options).toMatchObject({ host: 'cache.internal', port: 6379 });
    expect(options.tls).toBeUndefined();
  });

  it('ignores a placeholder URL and rejects a bad port', () => {
    expect(
      redisOptions(
        config({
          REDIS_URL: 'YOUR_REDIS_URL',
          REDIS_HOST: 'h',
          REDIS_PORT: '1',
        }),
      ),
    ).toMatchObject({ host: 'h' });
    expect(() =>
      redisOptions(config({ REDIS_HOST: 'h', REDIS_PORT: 'abc' })),
    ).toThrow('REDIS_PORT');
  });
});
