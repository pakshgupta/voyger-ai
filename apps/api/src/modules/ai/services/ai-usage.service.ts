import { Injectable, Logger, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';

import type { AiUsage } from '../../../models/aiUsage/aiUsage.model';
import { AITask } from '../types/ai-task.types';
import { AIUsageRecord } from '../types/ai-usage.type';
import { AICostService } from './ai-cost.service';

interface UsageParams {
  requestId?: string;
  userId?: string;
  task: AITask;
  provider: string;
  model: string;
  inputTokens?: number;
  cachedInputTokens?: number;
  outputTokens?: number;
  reasoningTokens?: number;
  durationMs: number;
}

/**
 * Records every AI call with its tokens and cost: one log line, and one row
 * in `ai_usage` so real cost per user, task and model can be measured.
 * Saving never blocks or fails the AI call it describes.
 */
@Injectable()
export class AIUsageService {
  private readonly logger = new Logger(AIUsageService.name);

  constructor(
    private readonly aiCostService: AICostService,
    @Optional()
    @InjectModel('AiUsage')
    private readonly usageModel?: Model<AiUsage>,
  ) {}

  recordSuccess(params: UsageParams): AIUsageRecord {
    return this.record(params, true);
  }

  recordFailure(params: UsageParams & { error: string }): AIUsageRecord {
    return this.record(params, false, params.error);
  }

  private record(
    params: UsageParams,
    success: boolean,
    error?: string,
  ): AIUsageRecord {
    const inputTokens = params.inputTokens ?? 0;
    const outputTokens = params.outputTokens ?? 0;
    const cost = this.aiCostService.calculateCost(params.model, {
      inputTokens,
      cachedInputTokens: params.cachedInputTokens,
      outputTokens,
    });

    const record: AIUsageRecord = {
      requestId: params.requestId,
      userId: params.userId,
      task: params.task,
      provider: params.provider,
      model: params.model,
      inputTokens,
      cachedInputTokens: params.cachedInputTokens ?? 0,
      outputTokens,
      reasoningTokens: params.reasoningTokens ?? 0,
      totalTokens: inputTokens + outputTokens,
      estimatedCostUsd: cost ?? 0,
      priced: cost !== null,
      success,
      ...(error && { error: error.slice(0, 500) }),
      durationMs: params.durationMs,
      createdAt: new Date(),
    };

    this.log(record);
    this.save(record);

    return record;
  }

  private log(record: AIUsageRecord): void {
    if (!record.priced) {
      this.logger.warn(
        `No price configured for model "${record.model}"; add it to ai-pricing.config.ts.`,
      );
    }

    this.logger.log({
      requestId: record.requestId,
      userId: record.userId,
      task: record.task,
      model: record.model,
      inputTokens: record.inputTokens,
      cachedInputTokens: record.cachedInputTokens,
      outputTokens: record.outputTokens,
      reasoningTokens: record.reasoningTokens,
      estimatedCostUsd: record.estimatedCostUsd,
      success: record.success,
      durationMs: record.durationMs,
    });
  }

  private save(record: AIUsageRecord): void {
    if (!this.usageModel) return;

    this.usageModel.create(record).catch((error: unknown) => {
      this.logger.warn(
        `Could not save AI usage: ${error instanceof Error ? error.message : String(error)}`,
      );
    });
  }
}
