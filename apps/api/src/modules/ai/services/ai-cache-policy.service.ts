import { Injectable } from '@nestjs/common';

import { AI_CACHE_CONFIG } from '../constants/ai-cache.config';

import { AITask } from '../types/ai-task.types';
import type { AIRequest } from '../types/ai.request.type';

@Injectable()
export class AICachePolicyService {
  shouldCache(task: AITask, request: AIRequest): boolean {
    const config = AI_CACHE_CONFIG[task];

    if (!config?.enabled) {
      return false;
    }

    /**
     * Never cache requests that contain
     * user-specific context.
     */
    if (request.userId) {
      return false;
    }

    /**
     * Conversation-specific requests should
     * not be shared through the general cache.
     */
    if (request.requestId) {
      return false;
    }

    return true;
  }

  getTtl(task: AITask): number {
    return AI_CACHE_CONFIG[task]?.ttlSeconds ?? 0;
  }
}
