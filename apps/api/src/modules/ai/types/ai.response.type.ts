import type { AIToolCall } from './ai-message.type';

export interface AIUsage {
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
}

export interface AIResponse {
  content: string;
  provider: string;
  model: string;
  finishReason?: string;
  usage?: AIUsage;
  toolCalls?: AIToolCall[];
}
