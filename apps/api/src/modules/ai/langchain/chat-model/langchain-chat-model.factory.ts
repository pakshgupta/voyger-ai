import { Inject, Injectable } from '@nestjs/common';

import type { AIProvider } from '../../providers/ai-provider.interface';
import { AIRequestBuilder } from '../../providers/ai-request.builder';
import { AI_PROVIDER_TOKEN } from '../../providers/provider.tokens';
import type { AITask } from '../../types/ai-task.types';
import { AIRouterChatModel } from './ai-router.chat-model';

export interface ChatModelOptions {
  task: AITask;
  userId?: string;
  requestId?: string;
}

@Injectable()
export class LangChainChatModelFactory {
  constructor(
    @Inject(AI_PROVIDER_TOKEN)
    private readonly provider: AIProvider,
    private readonly requestBuilder: AIRequestBuilder,
  ) {}

  /** Chat models are cheap and carry per-request identity; create per call. */
  create(options: ChatModelOptions): AIRouterChatModel {
    return new AIRouterChatModel({
      provider: this.provider,
      requestBuilder: this.requestBuilder,
      ...options,
    });
  }
}
