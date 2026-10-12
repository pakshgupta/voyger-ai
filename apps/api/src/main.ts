import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { originCheck } from './common/middleware/origin-check.middleware';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { setupSwagger } from './config/swagger.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api/v1');

  app.use(helmet());

  const allowedOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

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

  Logger.log(`📚 Swagger Docs: http://localhost:${port}/docs`, 'Bootstrap');
}

bootstrap();
