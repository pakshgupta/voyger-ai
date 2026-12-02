import { AITask } from './ai-task.types';

export interface AIUsageRecord {
  requestId?: string;
  userId?: string;
  task: AITask;
  provider: string;
  model: string;
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  totalTokens: number;
  /** 0 when `priced` is false. */
  estimatedCostUsd: number;
  /** False when the model has no price configured. */
  priced: boolean;
  success: boolean;
  error?: string;
  durationMs: number;
  createdAt: Date;
}
