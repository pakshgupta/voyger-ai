import { Inject, Injectable, Logger } from '@nestjs/common';

import { infer as Infer, ZodTypeAny } from 'zod';

import type { AIRequest } from '../types/ai.request.type';
import type { AIResponse } from '../types/ai.response.type';
import type { AIProvider } from './ai-provider.interface';

import { AIRateLimitService } from '../services/ai-rate-limit.service';
import { AIRetryService } from '../services/ai-retry.service';
import { AIUsageService } from '../services/ai-usage.service';
import { AITask } from '../types/ai-task.types';
import { AIUsageAwareProvider } from './ai-usage-aware-provider.interface';
import { ANTHROPIC_AI_PROVIDER, OPENAI_AI_PROVIDER } from './provider.tokens';

@Injectable()
export class AIProviderRouter implements AIProvider {
  private readonly logger = new Logger(AIProviderRouter.name);

  constructor(
    @Inject(OPENAI_AI_PROVIDER)
    private readonly primary: AIProvider & AIUsageAwareProvider,

    @Inject(ANTHROPIC_AI_PROVIDER)
    private readonly fallback: AIProvider & AIUsageAwareProvider,

    private readonly aiUsageService: AIUsageService,

    private readonly aiRetryService: AIRetryService,

    private readonly aiRateLimitService: AIRateLimitService,
  ) {}

  async chat(request: AIRequest): Promise<AIResponse> {
    const startedAt = Date.now();
    try {
      const response = await this.executeWithRateLimit(request, () =>
        this.aiRetryService.execute(() => this.primary.chat(request)),
      );
      this.aiUsageService.recordSuccess({
        requestId: request.requestId,
        userId: request.userId,
        task: request.task ?? AITask.SIMPLE_CHAT,
        provider: response.provider,
        model: response.model,
        inputTokens: response.usage?.inputTokens,
        outputTokens: response.usage?.outputTokens,
        durationMs: Date.now() - startedAt,
      });
      return response;
    } catch (error) {
      this.aiUsageService.recordFailure({
        requestId: request.requestId,
        userId: request.userId,
        task: request.task ?? AITask.SIMPLE_CHAT,
        provider: 'openai',
        model: request.model ?? 'unknown',
        durationMs: Date.now() - startedAt,
        error:
          error instanceof Error
            ? error.message
            : 'Primary AI provider failed.',
      });
      this.logger.warn(
        'Primary AI provider failed. Falling back to secondary provider.',
      );

      const fallbackStartedAt = Date.now();

      try {
        const response = await this.executeWithRateLimit(request, () =>
          this.aiRetryService.execute(() => this.fallback.chat(request)),
        );
        this.aiUsageService.recordSuccess({
          requestId: request.requestId,
          userId: request.userId,
          task: request.task ?? AITask.SIMPLE_CHAT,
          provider: response.provider,
          model: response.model,
          inputTokens: response.usage?.inputTokens,
          outputTokens: response.usage?.outputTokens,
          durationMs: Date.now() - fallbackStartedAt,
        });

        return response;
      } catch (fallbackError) {
        this.aiUsageService.recordFailure({
          requestId: request.requestId,
          userId: request.userId,
          task: request.task ?? AITask.SIMPLE_CHAT,
          provider: 'anthropic',
          model: request.model ?? 'unknown',
          durationMs: Date.now() - fallbackStartedAt,
          error:
            fallbackError instanceof Error
              ? fallbackError.message
              : 'Fallback AI provider failed.',
        });

        throw fallbackError;
      }
    }
  }

  async structuredOutput<TSchema extends ZodTypeAny>(
    request: AIRequest,
    schema: TSchema,
  ): Promise<Infer<TSchema>> {
    const startedAt = Date.now();

    try {
      const provider = this.primary;

      const response = await this.executeWithRateLimit(request, () =>
        this.aiRetryService.execute(() =>
          provider.structuredOutputWithUsage(request, schema),
        ),
      );

      this.aiUsageService.recordSuccess({
        requestId: request.requestId,
        userId: request.userId,
        task: request.task ?? AITask.SIMPLE_CHAT,
        provider: response.usage.provider,
        model: response.usage.model,
        inputTokens: response.usage.inputTokens,
        outputTokens: response.usage.outputTokens,
        durationMs: Date.now() - startedAt,
      });

      return response.data;
    } catch (error) {
      this.aiUsageService.recordFailure({
        requestId: request.requestId,
        userId: request.userId,
        task: request.task ?? AITask.SIMPLE_CHAT,
        provider: 'openai',
        model: request.model ?? 'unknown',
        durationMs: Date.now() - startedAt,
        error:
          error instanceof Error
            ? error.message
            : 'Primary AI provider failed.',
      });

      this.logger.warn(
        'Primary AI provider structured output failed. Falling back to secondary provider.',
      );

      const fallbackStartedAt = Date.now();

      try {
        const provider = this.fallback;

        const response = await this.executeWithRateLimit(request, () =>
          this.aiRetryService.execute(() =>
            provider.structuredOutputWithUsage(request, schema),
          ),
        );

        this.aiUsageService.recordSuccess({
          requestId: request.requestId,
          userId: request.userId,
          task: request.task ?? AITask.SIMPLE_CHAT,
          provider: response.usage.provider,
          model: response.usage.model,
          inputTokens: response.usage.inputTokens,
          outputTokens: response.usage.outputTokens,
          durationMs: Date.now() - fallbackStartedAt,
        });

        return response.data;
      } catch (fallbackError) {
        this.aiUsageService.recordFailure({
          requestId: request.requestId,
          userId: request.userId,
          task: request.task ?? AITask.SIMPLE_CHAT,
          provider: 'anthropic',
          model: request.model ?? 'unknown',
          durationMs: Date.now() - fallbackStartedAt,
          error:
            fallbackError instanceof Error
              ? fallbackError.message
              : 'Fallback AI provider failed.',
        });

        throw fallbackError;
      }
    }
  }
  private async executeWithRateLimit<T>(
    request: AIRequest,
    operation: () => Promise<T>,
  ): Promise<T> {
    if (request.userId) {
      this.aiRateLimitService.checkUserLimit(request.userId);
    }

    this.aiRateLimitService.acquireConcurrencySlot();

    try {
      return await operation();
    } finally {
      this.aiRateLimitService.releaseConcurrencySlot();
    }
  }
}
