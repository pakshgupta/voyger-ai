export class AIRateLimitError extends Error {
  readonly code = 'AI_RATE_LIMIT_EXCEEDED';

  constructor(message = 'AI request rate limit exceeded.') {
    super(message);
    this.name = 'AIRateLimitError';
  }
}
