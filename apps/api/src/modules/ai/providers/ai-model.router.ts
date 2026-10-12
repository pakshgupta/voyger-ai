import { Injectable } from '@nestjs/common';

import {
  AI_MODEL_CONFIG,
  AIModelConfig,
  AIProviderName,
} from '../constants/ai-models.config';
import { AITask } from '../types/ai-task.types';
import type { AIRequest } from '../types/ai.request.type';

/** `model` is undefined when the provider's own default applies. */
export interface AIRouteTarget {
  provider: AIProviderName;
  model?: string;
}

export interface AIRoute {
  primary: AIRouteTarget;
  fallback: AIRouteTarget;
}

const DEFAULT_PRIMARY: AIProviderName = 'openai';

@Injectable()
export class AIModelRouter {
  getConfig(task: AITask): AIModelConfig {
    const config = AI_MODEL_CONFIG[task];

    if (!config) {
      throw new Error(`No AI model configuration found for task "${task}".`);
    }

    return config;
  }

  /**
   * Decides which provider and model serve a request, and which take over
   * on failure. An explicit `request.model` overrides only the primary
   * model; it is never forwarded to the fallback provider because model
   * ids are provider-specific.
   */
  resolveRoute(request: Pick<AIRequest, 'task' | 'model'>): AIRoute {
    if (!request.task) {
      return {
        primary: {
          provider: DEFAULT_PRIMARY,
          model: request.model,
        },
        fallback: { provider: this.other(DEFAULT_PRIMARY) },
      };
    }

    const config = this.getConfig(request.task);

    return {
      primary: {
        provider: config.provider,
        model: request.model ?? config.model,
      },
      fallback: { ...config.fallback },
    };
  }

  private other(provider: AIProviderName): AIProviderName {
    return provider === 'openai' ? 'anthropic' : 'openai';
  }
}
