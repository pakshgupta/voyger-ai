import { BadRequestException } from '@nestjs/common';
import { ZodError } from 'zod';

export class ZodValidationException extends BadRequestException {
  constructor(error: ZodError) {
    super({
      message: 'Validation failed',
      errors: error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
        code: issue.code,
      })),
    });
  }
}
