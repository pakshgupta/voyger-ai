import { Injectable } from '@nestjs/common';
import { AIFailure, AIFailureType } from '../types/ai-failure.type';

@Injectable()
export class AIFailureClassifierService {
  classify(error: unknown, provider: string): AIFailure {
    if (!(error instanceof Error)) {
      return {
        type: AIFailureType.UNKNOWN,
        message: 'Unknown AI provider error.',
        provider,
        retryable: true,
        fallbackable: true,
      };
    }

    const message = error.message.toLowerCase();

    if (
      message.includes('timeout') ||
      message.includes('timed out') ||
      message.includes('aborted')
    ) {
      return {
        type: AIFailureType.TIMEOUT,
        message: error.message,
        provider,
        retryable: true,
        fallbackable: true,
      };
    }

    if (message.includes('rate limit') || message.includes('429')) {
      return {
        type: AIFailureType.RATE_LIMIT,
        message: error.message,
        provider,
        retryable: true,
        fallbackable: true,
      };
    }

    if (
      message.includes('network') ||
      message.includes('fetch failed') ||
      message.includes('connection')
    ) {
      return {
        type: AIFailureType.NETWORK,
        message: error.message,
        provider,
        retryable: true,
        fallbackable: true,
      };
    }

    if (
      message.includes('authentication') ||
      message.includes('unauthorized') ||
      message.includes('401')
    ) {
      return {
        type: AIFailureType.AUTHENTICATION,
        message: error.message,
        provider,
        retryable: false,
        fallbackable: true,
      };
    }

    if (
      message.includes('validation') ||
      message.includes('invalid request') ||
      message.includes('bad request') ||
      message.includes('400')
    ) {
      return {
        type: AIFailureType.INVALID_REQUEST,
        message: error.message,
        provider,
        retryable: false,
        fallbackable: false,
      };
    }

    if (
      message.includes('schema') ||
      message.includes('parse') ||
      message.includes('structured output')
    ) {
      return {
        type: AIFailureType.INVALID_RESPONSE,
        message: error.message,
        provider,
        retryable: false,
        fallbackable: true,
      };
    }

    return {
      type: AIFailureType.PROVIDER_ERROR,
      message: error.message,
      provider,
      retryable: true,
      fallbackable: true,
    };
  }
}
