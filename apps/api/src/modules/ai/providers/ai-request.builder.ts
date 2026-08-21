import { Injectable } from '@nestjs/common';

import { AI_MODEL_CONFIG } from '../constants/ai-models.config';
import { AIContextBudgetService } from '../services/ai-context-budget.service';
import { AITask } from '../types/ai-task.types';
import type { AIRequest } from '../types/ai.request.type';

@Injectable()
export class AIRequestBuilder {
  constructor(private readonly contextBudgetService: AIContextBudgetService) {}
  build(
    task: AITask,
    request: Omit<AIRequest, 'model' | 'temperature' | 'maxTokens' | 'task'>,
  ): AIRequest {
    const config = AI_MODEL_CONFIG[task];

    if (!config) {
      throw new Error(`No AI configuration found for task "${task}".`);
    }

    const systemPrompt = this.contextBudgetService.truncate(
      request.systemPrompt,
      task,
    );

    const userPrompt = this.contextBudgetService.truncate(
      request.userPrompt,
      task,
    );

    return {
      ...request,
      systemPrompt,
      userPrompt,
      model: config.model,
      temperature: config.temperature,
      maxTokens: config.maxTokens,
      task,
    };
  }
}
