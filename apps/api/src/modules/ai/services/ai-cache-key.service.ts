import { Injectable } from '@nestjs/common';
import { createHash } from 'crypto';

import { AITask } from '../types/ai-task.types';
import type { AIRequest } from '../types/ai.request.type';

@Injectable()
export class AICacheKeyService {
  generate(task: AITask, request: AIRequest): string {
    const payload = {
      task,
      model: request.model ?? '',
      systemPrompt: request.systemPrompt,
      userPrompt: request.userPrompt,
      temperature: request.temperature ?? 0,
      maxTokens: request.maxTokens ?? 0,
    };
    const serialized = JSON.stringify(payload);
    const hash = createHash('sha256').update(serialized).digest('hex');
    return `ai:${task}:${hash}`;
  }
}
