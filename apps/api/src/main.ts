import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { parseAllowedOrigins } from './common/middleware/allowed-origins';
import { originCheck } from './common/middleware/origin-check.middleware';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { suspectKeys } from './config/env-value';
import { setupSwagger } from './config/swagger.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api/v1');

  app.use(helmet());

  const allowedOrigins = parseAllowedOrigins(process.env.CORS_ORIGINS);

  app.use(cookieParser());
  app.use(originCheck(allowedOrigins));

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
  });

  app.useGlobalFilters(new HttpExceptionFilter());

  app.useGlobalInterceptors(new ResponseInterceptor());
  setupSwagger(app);

  const port = process.env.PORT || 5000;

  await app.listen(port);

  Logger.log(
    `🚀 Voyager API running at http://localhost:${port}/api/v1`,
    'Bootstrap',
  );

  // The AI features need a working key; say so up front, not at first use.
  const badKeys = suspectKeys(['OPENAI_API_KEY', 'ANTHROPIC_API_KEY']);

  if (badKeys.length > 0) {
    Logger.warn(
      `${badKeys.join(', ')} looks missing or like a placeholder. Planner, companion and other AI features will fail with 503 until it is set to a real key.`,
      'Bootstrap',
    );
  }

  Logger.log(`Allowed origins: ${allowedOrigins.join(', ')}`, 'Bootstrap');

  Logger.log(`📚 Swagger Docs: http://localhost:${port}/docs`, 'Bootstrap');
}

bootstrap();
