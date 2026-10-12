import { Injectable } from '@nestjs/common';
import { createHash } from 'crypto';

import { resolveConversation } from '../providers/ai-message.util';
import { AITask } from '../types/ai-task.types';
import type { AIRequest } from '../types/ai.request.type';

@Injectable()
export class AICacheKeyService {
  /**
   * Keys are scoped by task and user. The hash covers the normalised
   * conversation (so `messages` and legacy prompt requests that mean the
   * same thing share a key) plus tools and generation settings.
   */
  generate(task: AITask, request: AIRequest): string {
    const conversation = resolveConversation(request);

    const payload = {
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

    return `ai:${task}:${scope}:${hash}`;
  }
}
