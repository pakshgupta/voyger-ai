import { AITask } from '../types/ai-task.types';

export type AIProviderName = 'openai' | 'anthropic';

export interface AIModelTarget {
  provider: AIProviderName;
  model: string;
}

export interface AIModelConfig extends AIModelTarget {
  maxTokens: number;
  temperature: number;
  /** Used when the primary target fails with a fallbackable error. */
  fallback: AIModelTarget;
}

const ANTHROPIC_FALLBACK: AIModelTarget = {
  provider: 'anthropic',
  model: process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-20250514',
};

export const AI_MODEL_CONFIG: Record<AITask, AIModelConfig> = {
  [AITask.SIMPLE_CHAT]: {
    provider: 'openai',

    model:
      process.env.OPENAI_CHEAP_MODEL ??
      process.env.OPENAI_MODEL ??
      'gpt-4o-mini',

    maxTokens: 1000,
    temperature: 0.3,
    fallback: ANTHROPIC_FALLBACK,
  },

  [AITask.TOOL_SELECTION]: {
    provider: 'openai',

    model:
      process.env.OPENAI_CHEAP_MODEL ??
      process.env.OPENAI_MODEL ??
      'gpt-4o-mini',

    maxTokens: 800,
    temperature: 0,
    fallback: ANTHROPIC_FALLBACK,
  },

  [AITask.PLANNING]: {
    provider: 'openai',

    model:
      process.env.OPENAI_REASONING_MODEL ??
      process.env.OPENAI_MODEL ??
      'gpt-4o',

    maxTokens: 3000,
    temperature: 0.2,
    fallback: ANTHROPIC_FALLBACK,
  },

  [AITask.FINAL_RESPONSE]: {
    provider: 'openai',

    model:
      process.env.OPENAI_CHEAP_MODEL ??
      process.env.OPENAI_MODEL ??
      'gpt-4o-mini',

    maxTokens: 1500,
    temperature: 0.3,
    fallback: ANTHROPIC_FALLBACK,
  },
};
