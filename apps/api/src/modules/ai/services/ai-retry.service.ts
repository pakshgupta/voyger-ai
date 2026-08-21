import { Injectable, Logger } from '@nestjs/common';

import { AI_RETRY_CONFIG, AIRetryConfig } from '../constants/ai-retry.config';

@Injectable()
export class AIRetryService {
  private readonly logger = new Logger(AIRetryService.name);

  async execute<T>(
    operation: () => Promise<T>,
    config: AIRetryConfig = AI_RETRY_CONFIG,
  ): Promise<T> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
      try {
        return await this.executeWithTimeout(operation, config.timeoutMs);
      } catch (error) {
        lastError = error;

        const shouldRetry = this.isRetryable(error);
        const hasAttemptsLeft = attempt < config.maxAttempts;
        if (!shouldRetry || !hasAttemptsLeft) {
          throw error;
        }
        const delay = this.calculateDelay(attempt, config);
        this.logger.warn(
          `AI request failed. Retrying attempt ${attempt + 1}/${config.maxAttempts} after ${delay}ms.`,
        );

        await this.sleep(delay);
      }
    }

    throw lastError;
  }

  private async executeWithTimeout<T>(
    operation: () => Promise<T>,
    timeoutMs: number,
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`AI request timed out after ${timeoutMs}ms.`));
      }, timeoutMs);

      operation()
        .then((result) => {
          clearTimeout(timer);
          resolve(result);
        })
        .catch((error) => {
          clearTimeout(timer);
          reject(new Error(error));
        });
    });
  }

  private isRetryable(error: unknown): boolean {
    if (error instanceof Error) {
      const message = error.message.toLowerCase();

      /**
       * Authentication and configuration
       * failures should not be retried.
       */
      if (
        message.includes('authentication') ||
        message.includes('api key') ||
        message.includes('unauthorized') ||
        message.includes('forbidden')
      ) {
        return false;
      }

      /**
       * Invalid requests generally won't
       * become valid by retrying.
       */
      if (
        message.includes('invalid request') ||
        message.includes('bad request')
      ) {
        return false;
      }

      /**
       * Network / timeout failures are
       * generally safe to retry.
       */
      if (
        message.includes('timeout') ||
        message.includes('timed out') ||
        message.includes('network') ||
        message.includes('socket') ||
        message.includes('connection')
      ) {
        return true;
      }
    }

    /**
     * Default:
     *
     * retry unknown errors because they may
     * represent temporary provider failures.
     */
    return true;
  }

  private calculateDelay(attempt: number, config: AIRetryConfig): number {
    const exponentialDelay =
      config.initialDelayMs * Math.pow(config.backoffMultiplier, attempt - 1);

    return Math.min(exponentialDelay, config.maxDelayMs);
  }

  private sleep(milliseconds: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
  }
}
