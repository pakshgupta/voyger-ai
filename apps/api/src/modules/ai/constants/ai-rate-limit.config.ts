export interface AIRateLimitConfig {
  maxRequestsPerWindow: number;
  windowMs: number;
  maxConcurrentRequests: number;
}

export const AI_RATE_LIMIT_CONFIG: AIRateLimitConfig = {
  maxRequestsPerWindow: 30,
  windowMs: 60_000,
  maxConcurrentRequests: 20,
};
