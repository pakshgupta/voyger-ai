import { envValue } from '../../../config/env-value';
import { AITask } from '../types/ai-task.types';

/** OpenAI only: the fallback is a second OpenAI model, not another vendor. */
export type AIProviderName = 'openai';

/**
 * How long a GPT-6 model thinks before answering. Thinking is billed as
 * output, so it is the main cost lever: `none` for chat-sized tasks, `low`
 * for planning. Ignored by models that don't reason.
 */
export type AIReasoningEffort = 'none' | 'low' | 'medium' | 'high';

export interface AIModelTarget {
  provider: AIProviderName;
  model: string;
}

export interface AIModelConfig extends AIModelTarget {
  maxTokens: number;
  /** Only sent to models that accept it (not GPT-6 while reasoning). */
  temperature: number;
  reasoningEffort: AIReasoningEffort;
  /** Used when the primary target fails with a fallbackable error. */
  fallback: AIModelTarget;
}

/**
 * Models, December 2026. GPT-4o, 4o-mini, 4.1 and 4.1-mini shut down on
 * 14 January 2027. Luna is the cheap everyday model ($0.10 in / $0.50 out
 * per 1M tokens) for chat and analysis; Terra plans trips and the way
 * there ($1 / $5); Sol is the stronger
 * fallback for planning ($2 / $10).
 *
 * OPENAI_MODEL is deliberately not used here: as a catch-all it once put
 * every task, chat included, on the expensive model.
 */
const CHEAP_MODEL = envValue('OPENAI_CHEAP_MODEL') ?? 'gpt-6-luna';
const PLANNING_MODEL = envValue('OPENAI_REASONING_MODEL') ?? 'gpt-6.1-terra';

/** Takes over when the primary model is down or rate limited. */
export const OPENAI_FALLBACK: AIModelTarget = {
  provider: 'openai',
  model: envValue('OPENAI_FALLBACK_MODEL') ?? 'gpt-6.1-terra',
};

/** Planning falls back to a stronger model, not a cheaper one. */
const PLANNING_FALLBACK: AIModelTarget = {
  provider: 'openai',
  model: envValue('OPENAI_PLANNING_FALLBACK_MODEL') ?? 'gpt-6.1-sol',
};

export const AI_MODEL_CONFIG: Record<AITask, AIModelConfig> = {
  [AITask.SIMPLE_CHAT]: {
    provider: 'openai',
    model: CHEAP_MODEL,
    maxTokens: 1000,
    temperature: 0.3,
    reasoningEffort: 'none',
    fallback: OPENAI_FALLBACK,
  },

  [AITask.TOOL_SELECTION]: {
    provider: 'openai',
    model: CHEAP_MODEL,
    maxTokens: 800,
    temperature: 0,
    reasoningEffort: 'none',
    fallback: OPENAI_FALLBACK,
  },

  [AITask.PLANNING]: {
    provider: 'openai',
    model: PLANNING_MODEL,
    maxTokens: 8000,
    temperature: 0.2,
    // The plan is grounded in real venues and checked in code, so the model
    // needn't think first: on the same Mussoorie trip, `none` matched `low`
    // in quality at about 60% of the time and fewer tokens.
    reasoningEffort: 'none',
    fallback: PLANNING_FALLBACK,
  },

  [AITask.ANALYSIS]: {
    provider: 'openai',
    model: CHEAP_MODEL,
    maxTokens: 4000,
    temperature: 0.3,
    reasoningEffort: 'low',
    fallback: OPENAI_FALLBACK,
  },

  [AITask.FINAL_RESPONSE]: {
    provider: 'openai',
    model: CHEAP_MODEL,
    maxTokens: 1500,
    temperature: 0.3,
    reasoningEffort: 'none',
    fallback: OPENAI_FALLBACK,
  },
};
