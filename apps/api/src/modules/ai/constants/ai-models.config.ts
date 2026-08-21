import { AITask } from '../types/ai-task.types';

export interface AIModelConfig {
  provider: 'openai' | 'anthropic';
  model: string;
  maxTokens: number;
  temperature: number;
}

export const AI_MODEL_CONFIG: Record<AITask, AIModelConfig> = {
  [AITask.SIMPLE_CHAT]: {
    provider: 'openai',

    model:
      process.env.OPENAI_CHEAP_MODEL ??
      process.env.OPENAI_MODEL ??
      'gpt-4o-mini',

    maxTokens: 1000,
    temperature: 0.3,
  },

  [AITask.TOOL_SELECTION]: {
    provider: 'openai',

    model:
      process.env.OPENAI_CHEAP_MODEL ??
      process.env.OPENAI_MODEL ??
      'gpt-4o-mini',

    maxTokens: 800,
    temperature: 0,
  },

  [AITask.PLANNING]: {
    provider: 'openai',

    model:
      process.env.OPENAI_REASONING_MODEL ??
      process.env.OPENAI_MODEL ??
      'gpt-4o',

    maxTokens: 3000,
    temperature: 0.2,
  },

  [AITask.FINAL_RESPONSE]: {
    provider: 'openai',

    model:
      process.env.OPENAI_CHEAP_MODEL ??
      process.env.OPENAI_MODEL ??
      'gpt-4o-mini',

    maxTokens: 1500,
    temperature: 0.3,
  },
};
