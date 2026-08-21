import { AITask } from './ai-task.types';

export interface AIUsageRecord {
  requestId?: string;
  userId?: string;
  task: AITask;
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  success: boolean;
  error?: string;
  durationMs: number;
  createdAt: Date;
}
