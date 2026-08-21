export interface AIUsageMetadata {
  provider: string;
  model: string;

  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}
