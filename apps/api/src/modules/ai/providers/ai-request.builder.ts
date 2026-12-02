import { Injectable } from '@nestjs/common';

import { AIContextBudgetService } from '../services/ai-context-budget.service';
import { AITask } from '../types/ai-task.types';
import type { AIRequest } from '../types/ai.request.type';
import { AIModelRouter } from './ai-model.router';

@Injectable()
export class AIRequestBuilder {
  constructor(
    private readonly contextBudgetService: AIContextBudgetService,
    private readonly modelRouter: AIModelRouter,
  ) {}

  build(
    task: AITask,
    request: Omit<
      AIRequest,
      'model' | 'temperature' | 'reasoningEffort' | 'maxTokens' | 'task'
    >,
  ): AIRequest {
    const config = this.modelRouter.getConfig(task);
    const truncate = (text?: string) =>
      text === undefined
        ? undefined
        : this.contextBudgetService.truncate(text, task);

    return {
      ...request,
      systemPrompt: truncate(request.systemPrompt),
      userPrompt: truncate(request.userPrompt),
      // Tool results can be large; plain text roles share the task budget.
      messages: request.messages?.map((message) => ({
        ...message,
        content: this.contextBudgetService.truncate(message.content, task),
      })),
      model: config.model,
      temperature: config.temperature,
      reasoningEffort: config.reasoningEffort,
      maxTokens: config.maxTokens,
      task,
    };
  }
}
