import { Injectable } from '@nestjs/common';
import { createHash } from 'crypto';

import { AI_CACHE_BUILD, AI_CACHE_VERSION } from '../constants/ai-cache.config';
import { resolveConversation } from '../providers/ai-message.util';
import { AITask } from '../types/ai-task.types';
import type { AIRequest } from '../types/ai.request.type';

@Injectable()
export class AICacheKeyService {
  private version: number = AI_CACHE_VERSION;
  private build: string = AI_CACHE_BUILD;

  /** A key service for another version or build (tests). */
  static for(version: number, build: string) {
    const service = new AICacheKeyService();
    service.version = version;
    service.build = build;
    return service;
  }

  /**
   * Keys are versioned, then scoped by task and user. The hash covers the
   * cache version and build (so a change to what is stored never reads an
   * old entry), the normalised conversation (so `messages` and legacy prompt
   * requests that mean the same thing share a key), tools (which carry any
   * output schema) and generation settings.
   */
  generate(task: AITask, request: AIRequest): string {
    const conversation = resolveConversation(request);

    const payload = {
      version: this.version,
      build: this.build,
      task,
      userId: request.userId ?? null,
      model: request.model ?? '',
      system: conversation.system ?? '',
      messages: conversation.messages,
      tools: request.tools ?? [],
      temperature: request.temperature ?? 0,
      maxTokens: request.maxTokens ?? 0,
    };
    const hash = createHash('sha256')
      .update(JSON.stringify(payload))
      .digest('hex');
    const scope = request.userId ? `user:${request.userId}` : 'shared';

    return `ai:v${this.version}:${task}:${scope}:${hash}`;
  }
}
