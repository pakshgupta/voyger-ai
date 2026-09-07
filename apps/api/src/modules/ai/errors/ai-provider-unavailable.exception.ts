import { ServiceUnavailableException } from '@nestjs/common';

export class AIProviderUnavailableException extends ServiceUnavailableException {
  constructor() {
    super('AI service is temporarily unavailable. Please try again later.');
  }
}
