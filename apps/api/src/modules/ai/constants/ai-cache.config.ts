import { AITask } from '../types/ai-task.types';

export interface AICacheConfig {
  enabled: boolean;

  ttlSeconds: number;
}

export const AI_CACHE_CONFIG: Record<AITask, AICacheConfig> = {
  [AITask.SIMPLE_CHAT]: {
    enabled: false,
    ttlSeconds: 300,
  },

  [AITask.TOOL_SELECTION]: {
    enabled: false,
    ttlSeconds: 60,
  },

  [AITask.PLANNING]: {
    enabled: false,
    ttlSeconds: 3600,
  },

  [AITask.ANALYSIS]: {
    enabled: false,
    ttlSeconds: 600,
  },

  [AITask.FINAL_RESPONSE]: {
    enabled: false,
    ttlSeconds: 600,
  },
};
