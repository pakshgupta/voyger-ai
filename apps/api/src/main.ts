import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { parseAllowedOrigins } from './common/middleware/allowed-origins';
import { originCheck } from './common/middleware/origin-check.middleware';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { initMonitoring } from './common/monitoring/monitoring';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { suspectKeys } from './config/env-value';
import { setupSwagger } from './config/swagger.config';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const production = process.env.NODE_ENV === 'production';

  // After create(): the config module has loaded .env by now.
  if (initMonitoring()) new Logger('Monitoring').log('Error reporting is on.');

  // Behind the host's load balancer (and the web app's proxy), the client's
  // address is in X-Forwarded-For. Without this every visitor looks like the
  // proxy, and they all share one rate limit. Set it to the number of proxies.
  const proxyHops = Number(process.env.TRUST_PROXY_HOPS ?? 0);
  if (proxyHops > 0) app.set('trust proxy', proxyHops);

  // Deploys stop the old process: finish requests, close Mongo/Redis/queues.
  app.enableShutdownHooks();

  app.setGlobalPrefix('api/v1');

  app.use(helmet());

  if (!process.env.CORS_ORIGINS && process.env.CORS_ORIGIN) {
    Logger.warn(
      'CORS_ORIGIN is set but the setting is CORS_ORIGINS; using it anyway. Rename it.',
      'Bootstrap',
    );
  }
  const allowedOrigins = parseAllowedOrigins(
    process.env.CORS_ORIGINS ?? process.env.CORS_ORIGIN,
  );

  app.use(cookieParser());
  app.use(originCheck(allowedOrigins));

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
  });

  app.useGlobalFilters(new HttpExceptionFilter());

  app.useGlobalInterceptors(new ResponseInterceptor());
  // API docs are for development; in production only when asked for.
  const swagger = !production || process.env.ENABLE_SWAGGER === 'true';
  if (swagger) setupSwagger(app);

  const port = process.env.PORT || 5000;

  // All interfaces, so the container's port mapping reaches it.
  await app.listen(port, '0.0.0.0');

  Logger.log(
    `🚀 Voyager API running at http://localhost:${port}/api/v1`,
    'Bootstrap',
  );

  // The AI features need a working key; say so up front, not at first use.
  const badKeys = suspectKeys(['OPENAI_API_KEY']);

  if (badKeys.length > 0) {
    Logger.warn(
      `${badKeys.join(', ')} looks missing or like a placeholder. Planner, companion and other AI features will fail with 503 until it is set to a real key.`,
      'Bootstrap',
    );
  }

  Logger.log(`Allowed origins: ${allowedOrigins.join(', ')}`, 'Bootstrap');

  if (swagger) {
    Logger.log(`📚 Swagger Docs: http://localhost:${port}/docs`, 'Bootstrap');
  }

  // Reminders and Today run on destination time zones; old data gets them
  // wrong when a country changes its clocks (Morocco, Sept 2026).
  Logger.log(
    `Node ${process.version}, time zone data ${process.versions.tz ?? 'unknown'}`,
    'Bootstrap',
  );
}

void bootstrap();
