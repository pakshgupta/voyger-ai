import { Injectable, Logger } from '@nestjs/common';
import { AIUsageRecord } from '../types/ai-usage.type';

import { AITask } from '../types/ai-task.types';
import { AICostService } from './ai-cost.service';

@Injectable()
export class AIUsageService {
  private readonly logger = new Logger(AIUsageService.name);

  constructor(private readonly aiCostService: AICostService) {}

  recordSuccess(params: {
    requestId?: string;
    userId?: string;
    task: AITask;
    provider: string;
    model: string;
    inputTokens?: number;
    outputTokens?: number;
    durationMs: number;
  }): AIUsageRecord {
    const inputTokens = params.inputTokens ?? 0;
    const outputTokens = params.outputTokens ?? 0;
    const totalTokens = inputTokens + outputTokens;
    const estimatedCostUsd = this.aiCostService.calculateCost(
      params.model,
      inputTokens,
      outputTokens,
    );

    const record: AIUsageRecord = {
      requestId: params.requestId,
      userId: params.userId,
      task: params.task,
      provider: params.provider,
      model: params.model,
      inputTokens,
      outputTokens,
      totalTokens,
      estimatedCostUsd,
      success: true,
      durationMs: params.durationMs,
      createdAt: new Date(),
    };
    this.log(record);
    return record;
  }

  recordFailure(params: {
    requestId?: string;
    userId?: string;
    task: AITask;
    provider: string;
    model: string;
    durationMs: number;
    error: string;
    inputTokens?: number;
    outputTokens?: number;
  }): AIUsageRecord {
    const inputTokens = params.inputTokens ?? 0;
    const outputTokens = params.outputTokens ?? 0;
    const totalTokens = inputTokens + outputTokens;
    const estimatedCostUsd = this.aiCostService.calculateCost(
      params.model,
      inputTokens,
      outputTokens,
    );

    const record: AIUsageRecord = {
      requestId: params.requestId,
      userId: params.userId,
      task: params.task,
      provider: params.provider,
      model: params.model,
      inputTokens,
      outputTokens,
      totalTokens,
      estimatedCostUsd,
      success: false,
      error: params.error,
      durationMs: params.durationMs,
      createdAt: new Date(),
    };
    this.log(record);
    return record;
  }

  private log(record: AIUsageRecord): void {
    this.logger.log({
      requestId: record.requestId,
      userId: record.userId,
      task: record.task,
      provider: record.provider,
      model: record.model,
      inputTokens: record.inputTokens,
      outputTokens: record.outputTokens,
      totalTokens: record.totalTokens,
      estimatedCostUsd: record.estimatedCostUsd,
      success: record.success,
      durationMs: record.durationMs,
    });
  }
}
