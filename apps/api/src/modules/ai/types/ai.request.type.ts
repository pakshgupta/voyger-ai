import { AIMessage, AIToolDefinition } from './ai-message.type';
import type { AIReasoningEffort } from '../constants/ai-models.config';
import { AITask } from './ai-task.types';

export interface AIRequest {
  /**
   * Conversation contract. When present and non-empty it takes precedence
   * over `userPrompt`; `systemPrompt` (if any) is prepended as the system
   * message.
   */
  messages?: AIMessage[];
  /** Tools the model may call. Required if `messages` contains tool calls. */
  tools?: AIToolDefinition[];

  /** Legacy single-turn path, kept as the fallback when `messages` is unset. */
  systemPrompt?: string;
  userPrompt?: string;

  temperature?: number;
  reasoningEffort?: AIReasoningEffort;
  maxTokens?: number;
  model?: string;
  task?: AITask;
  userId?: string;
  requestId?: string;
}
