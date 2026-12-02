import { AITask } from '../types/ai-task.types';

export interface AIContextBudget {
  maxInputCharacters: number;
  maxOutputTokens: number;
}

export const AI_CONTEXT_BUDGET: Record<AITask, AIContextBudget> = {
  [AITask.SIMPLE_CHAT]: {
    maxInputCharacters: 12_000,
    maxOutputTokens: 1_000,
  },

  [AITask.TOOL_SELECTION]: {
    maxInputCharacters: 16_000,
    maxOutputTokens: 800,
  },

  [AITask.PLANNING]: {
    maxInputCharacters: 40_000,
    maxOutputTokens: 3_000,
  },

  [AITask.ANALYSIS]: {
    maxInputCharacters: 40_000,
    maxOutputTokens: 3_000,
  },

  [AITask.FINAL_RESPONSE]: {
    maxInputCharacters: 30_000,
    maxOutputTokens: 1_500,
  },
};
