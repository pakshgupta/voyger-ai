import { AITask } from '../types/ai-task.types';

/**
 * Version of what the cache stores. Bump it when the shape of a cached
 * result changes: a response type, a parser, or a mapper. A JSON schema sent
 * to the model is a tool definition, which is already in the key.
 */
export const AI_CACHE_VERSION = 2;

/**
 * The deployed commit, also in every key, so each deploy starts with an
 * empty cache: a forgotten version bump can't serve an old shape to new
 * code. Entries from earlier builds are never read and expire by TTL.
 */
export const AI_CACHE_BUILD =
  process.env.RENDER_GIT_COMMIT ?? process.env.SENTRY_RELEASE ?? 'dev';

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
