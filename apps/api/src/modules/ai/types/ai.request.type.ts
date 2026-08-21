import { AITask } from './ai-task.types';

export interface AIRequest {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
  model?: string;
  task?: AITask;
  userId?: string;
  requestId?: string;
}
