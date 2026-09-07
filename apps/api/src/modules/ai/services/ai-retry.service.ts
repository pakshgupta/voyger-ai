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
          `AI request failed. Retrying attempt ${
            attempt + 1
          }/${config.maxAttempts} after ${delay}ms.`,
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
      let settled = false;

      const timer = setTimeout(() => {
        if (settled) {
          return;
        }

        settled = true;

        reject(new Error(`AI request timed out after ${timeoutMs}ms.`));
      }, timeoutMs);

      operation()
        .then((result) => {
          if (settled) {
            return;
          }

          settled = true;
          clearTimeout(timer);

          resolve(result);
        })
        .catch((error: unknown) => {
          if (settled) {
            return;
          }

          settled = true;
          clearTimeout(timer);

          if (error instanceof Error) {
            reject(error);
            return;
          }

          reject(
            new Error(
              typeof error === 'string' ? error : 'Unknown AI provider error.',
            ),
          );
        });
    });
  }

  private isRetryable(error: unknown): boolean {
    if (!(error instanceof Error)) {
      return true;
    }

    const message = error.message.toLowerCase();

    /**
     * ----------------------------------------------------------
     * Non-retryable errors
     * ----------------------------------------------------------
     *
     * Retrying these requests will normally produce
     * the same result.
     */

    if (
      message.includes('authentication') ||
      message.includes('api key') ||
      message.includes('unauthorized') ||
      message.includes('forbidden') ||
      message.includes('401') ||
      message.includes('403')
    ) {
      return false;
    }

    if (
      message.includes('invalid request') ||
      message.includes('bad request') ||
      message.includes('validation') ||
      message.includes('400')
    ) {
      return false;
    }

    /**
     * ----------------------------------------------------------
     * Retryable provider failures
     * ----------------------------------------------------------
     */

    if (
      message.includes('timeout') ||
      message.includes('timed out') ||
      message.includes('network') ||
      message.includes('socket') ||
      message.includes('connection') ||
      message.includes('rate limit') ||
      message.includes('too many requests') ||
      message.includes('429') ||
      message.includes('temporarily unavailable') ||
      message.includes('503') ||
      message.includes('502') ||
      message.includes('504')
    ) {
      return true;
    }

    /**
     * ----------------------------------------------------------
     * Unknown provider errors
     * ----------------------------------------------------------
     *
     * Keep the existing behavior:
     * unknown provider errors are considered potentially
     * transient and therefore retryable.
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
