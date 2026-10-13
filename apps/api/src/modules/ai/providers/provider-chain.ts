import { Logger } from '@nestjs/common';

/**
 * Tries each provider in order and returns the first success. Failures are
 * logged (message only) and the *last* error is thrown if every provider
 * fails, so callers still see why the final attempt failed.
 */
export async function firstSuccessful<TProvider extends object, TResult>(
  providers: TProvider[],
  run: (provider: TProvider) => Promise<TResult>,
  logger: Logger,
): Promise<TResult> {
  let lastError: unknown;

  for (const provider of providers) {
    try {
      return await run(provider);
    } catch (error) {
      lastError = error;
      logger.warn(
        `${provider.constructor.name} failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  throw lastError;
}
