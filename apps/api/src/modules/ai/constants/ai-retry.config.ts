export interface AIRetryConfig {
  maxAttempts: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
  timeoutMs: number;
}

export const AI_RETRY_CONFIG: AIRetryConfig = {
  /**
   * Total attempts include the first request.
   *
   * 3 means:
   *
   * attempt 1
   * retry 1
   * retry 2
   */
  maxAttempts: 3,
  initialDelayMs: 500,
  maxDelayMs: 5_000,
  backoffMultiplier: 2,

  /**
   * Maximum time allowed for one LLM request.
   */
  timeoutMs: 30_000,
};
