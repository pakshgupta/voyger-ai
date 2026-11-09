import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ZodError } from 'zod';
import { reportError } from '../monitoring/monitoring';
import { ZodValidationException } from '../pipes/zod-validation.exception';

/** "/api/v1/shared/:token", or just the method when no route matched. */
function routeOf(request: Request): string | undefined {
  const pattern = (request.route as { path?: string } | undefined)?.path;
  return pattern ? `${request.baseUrl}${pattern}` : undefined;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(thrown: unknown, host: ArgumentsHost): void {
    // Controllers validate with `Schema.parse(...)`: bad input is the
    // client's mistake (400 with the fields), not a server error.
    const exception =
      thrown instanceof ZodError ? new ZodValidationException(thrown) : thrown;

    const ctx = host.switchToHttp();

    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const error =
      exception instanceof HttpException
        ? exception.getResponse()
        : 'Internal Server Error';

    // Only server faults are errors; 4xx (bad input, not found, bots
    // probing URLs) would bury them.
    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.url}`,
        exception instanceof Error ? exception.stack : undefined,
      );
      reportError(exception, {
        method: request.method,
        // The route pattern, not the URL: paths can carry tokens (/shared/…).
        route: routeOf(request),
        status,
      });
    } else {
      this.logger.warn(`${status} ${request.method} ${request.url}`);
    }

    response.status(status).json({
      success: false,
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      error,
    });
  }
}
