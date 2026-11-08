import { envValue } from '../../../config/env-value';
import { AITask } from '../types/ai-task.types';

/** OpenAI only: the fallback is a second OpenAI model, not another vendor. */
export type AIProviderName = 'openai';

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

/** Takes over when the primary model is down or rate limited. */
export const OPENAI_FALLBACK: AIModelTarget = {
  provider: 'openai',
  model: envValue('OPENAI_FALLBACK_MODEL') ?? 'gpt-4.1-mini',
};

/** Planning falls back to the strong model's sibling, not the cheap one. */
const PLANNING_FALLBACK: AIModelTarget = {
  provider: 'openai',
  model: envValue('OPENAI_PLANNING_FALLBACK_MODEL') ?? 'gpt-4.1',
};

export const AI_MODEL_CONFIG: Record<AITask, AIModelConfig> = {
  [AITask.SIMPLE_CHAT]: {
    provider: 'openai',

    model:
      envValue('OPENAI_CHEAP_MODEL') ??
      envValue('OPENAI_MODEL') ??
      'gpt-4o-mini',

    maxTokens: 1000,
    temperature: 0.3,
    fallback: OPENAI_FALLBACK,
  },

  [AITask.TOOL_SELECTION]: {
    provider: 'openai',

    model:
      envValue('OPENAI_CHEAP_MODEL') ??
      envValue('OPENAI_MODEL') ??
      'gpt-4o-mini',

    maxTokens: 800,
    temperature: 0,
    fallback: OPENAI_FALLBACK,
  },

  [AITask.PLANNING]: {
    provider: 'openai',

    model:
      envValue('OPENAI_REASONING_MODEL') ??
      envValue('OPENAI_MODEL') ??
      'gpt-4o',

    maxTokens: 8000,
    temperature: 0.2,
    fallback: PLANNING_FALLBACK,
  },

  [AITask.FINAL_RESPONSE]: {
    provider: 'openai',

    model:
      envValue('OPENAI_CHEAP_MODEL') ??
      envValue('OPENAI_MODEL') ??
      'gpt-4o-mini',

    maxTokens: 1500,
    temperature: 0.3,
    fallback: OPENAI_FALLBACK,
  },
};
