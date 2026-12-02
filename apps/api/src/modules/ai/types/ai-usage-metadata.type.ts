export interface AIUsageMetadata {
  provider: string;
  model: string;

  inputTokens: number;
  /** Part of `inputTokens` served from the prompt cache. */
  cachedInputTokens?: number;
  outputTokens: number;
  /** Part of `outputTokens` spent thinking before answering. */
  reasoningTokens?: number;
  totalTokens: number;
}
