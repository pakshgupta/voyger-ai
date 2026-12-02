import { Inject, Injectable, Logger } from '@nestjs/common';

import { infer as Infer, ZodTypeAny } from 'zod';

import type { AIRequest } from '../types/ai.request.type';
import type { AIResponse } from '../types/ai.response.type';
import type { AIProvider } from './ai-provider.interface';

import { AICacheKeyService } from '../services/ai-cache-key.service';
import { AICachePolicyService } from '../services/ai-cache-policy.service';
import { AICacheService } from '../services/ai-cache.service';
import { AIFailurePolicyService } from '../services/ai-failure-policy.service';
import { AIRateLimitService } from '../services/ai-rate-limit.service';
import { AIRetryService } from '../services/ai-retry.service';
import { AIUsageService } from '../services/ai-usage.service';

import type { AIProviderName } from '../constants/ai-models.config';
import { AITask } from '../types/ai-task.types';

import { AIUsageAwareProvider } from './ai-usage-aware-provider.interface';
import { resolveConversation } from './ai-message.util';
import { AIModelRouter, AIRouteTarget } from './ai-model.router';
import { OPENAI_AI_PROVIDER } from './provider.tokens';

import { AIProviderUnavailableException } from '../errors/ai-provider-unavailable.exception';

type RoutedProvider = AIProvider & AIUsageAwareProvider;

interface UsageSnapshot {
  provider: string;
  model: string;
  inputTokens?: number;
  cachedInputTokens?: number;
  outputTokens?: number;
  reasoningTokens?: number;
}

@Injectable()
export class AIProviderRouter implements AIProvider {
  private readonly logger = new Logger(AIProviderRouter.name);

  private readonly providers: Record<AIProviderName, RoutedProvider>;

  constructor(
    @Inject(OPENAI_AI_PROVIDER)
    openai: RoutedProvider,

    private readonly modelRouter: AIModelRouter,
    private readonly aiUsageService: AIUsageService,
    private readonly aiRetryService: AIRetryService,
    private readonly aiRateLimitService: AIRateLimitService,
    private readonly aiCacheService: AICacheService,
    private readonly aiCacheKeyService: AICacheKeyService,
    private readonly aiCachePolicyService: AICachePolicyService,
    private readonly aiFailurePolicyService: AIFailurePolicyService,
  ) {
    this.providers = { openai };
  }

  // ============================================================
  // CHAT
  // ============================================================

  async chat(request: AIRequest): Promise<AIResponse> {
    resolveConversation(request);

    return this.runWithFallback(
      request,
      (provider, routed) => provider.chat(routed),
      (response) => ({
        provider: response.provider,
        model: response.model,
        inputTokens: response.usage?.inputTokens,
        cachedInputTokens: response.usage?.cachedInputTokens,
        outputTokens: response.usage?.outputTokens,
        reasoningTokens: response.usage?.reasoningTokens,
      }),
    );
  }

  // ============================================================
  // STRUCTURED OUTPUT
  // ============================================================

  async structuredOutput<TSchema extends ZodTypeAny>(
    request: AIRequest,
    schema: TSchema,
  ): Promise<Infer<TSchema>> {
    resolveConversation(request);

    const cached = await this.getCached<Infer<TSchema>>(request);

    if (cached !== null) {
      return cached;
    }

    const result = await this.runWithFallback(
      request,
      (provider, routed) => provider.structuredOutputWithUsage(routed, schema),
      (response) => response.usage,
    );

    await this.cacheResult(request, result.data);

    return result.data;
  }

  // ============================================================
  // ROUTING: RATE LIMIT -> PRIMARY (RETRY) -> FALLBACK (RETRY)
  // ============================================================

  private async runWithFallback<T>(
    request: AIRequest,
    call: (provider: RoutedProvider, routed: AIRequest) => Promise<T>,
    usageOf: (result: T) => UsageSnapshot,
  ): Promise<T> {
    const route = this.modelRouter.resolveRoute(request);

    // Local limits are checked once, outside the provider try/catch, so a
    // limit error is surfaced as-is (never treated as a provider failure or
    // sent to the fallback) and a fallback attempt costs no extra quota.
    this.acquire(request);

    try {
      let primaryReason = '';

      try {
        return await this.attempt(route.primary, request, call, usageOf);
      } catch (error) {
        primaryReason = describeFailure(error);

        if (
          !this.aiFailurePolicyService.shouldFallback(
            error,
            route.primary.provider,
          )
        ) {
          throw error;
        }

        this.logger.warn(
          `Primary AI provider "${route.primary.provider}" failed (${primaryReason}). Falling back to "${route.fallback.provider}".`,
        );
      }

      try {
        return await this.attempt(route.fallback, request, call, usageOf);
      } catch (error) {
        this.logger.error(
          `Primary and fallback AI providers failed. ${route.primary.provider}: ${primaryReason}; ${route.fallback.provider}: ${describeFailure(error)}`,
        );

        throw new AIProviderUnavailableException();
      }
    } finally {
      this.aiRateLimitService.releaseConcurrencySlot();
    }
  }

  private async attempt<T>(
    target: AIRouteTarget,
    request: AIRequest,
    call: (provider: RoutedProvider, routed: AIRequest) => Promise<T>,
    usageOf: (result: T) => UsageSnapshot,
  ): Promise<T> {
    const routed: AIRequest = { ...request, model: target.model };
    const task = request.task ?? AITask.SIMPLE_CHAT;
    const startedAt = Date.now();

    try {
      const result = await this.aiRetryService.execute(() =>
        call(this.providers[target.provider], routed),
      );

      this.aiUsageService.recordSuccess({
        requestId: request.requestId,
        userId: request.userId,
        task,
        ...usageOf(result),
        durationMs: Date.now() - startedAt,
      });

      return result;
    } catch (error) {
      this.aiUsageService.recordFailure({
        requestId: request.requestId,
        userId: request.userId,
        task,
        provider: target.provider,
        model: target.model ?? 'unknown',
        durationMs: Date.now() - startedAt,
        error:
          error instanceof Error ? error.message : 'AI provider call failed.',
      });

      throw error;
    }
  }

  // ============================================================
  // RATE LIMIT + CONCURRENCY
  // ============================================================

  private acquire(request: AIRequest): void {
    if (request.userId) {
      this.aiRateLimitService.checkUserLimit(request.userId);
    }

    this.aiRateLimitService.acquireConcurrencySlot();
  }

  // ============================================================
  // CACHE
  // ============================================================

  private async getCached<T>(request: AIRequest): Promise<T | null> {
    if (!request.task) {
      return null;
    }

    if (!this.aiCachePolicyService.shouldCache(request.task, request)) {
      return null;
    }

    const key = this.aiCacheKeyService.generate(request.task, request);

    return this.aiCacheService.get<T>(key);
  }

  private async cacheResult<T>(request: AIRequest, result: T): Promise<void> {
    if (!request.task) {
      return;
    }

    if (!this.aiCachePolicyService.shouldCache(request.task, request)) {
      return;
    }

    const key = this.aiCacheKeyService.generate(request.task, request);

    const ttl = this.aiCachePolicyService.getTtl(request.task);

    if (ttl <= 0) {
      return;
    }

    await this.aiCacheService.set(key, result, ttl);
  }
}

/** Status and message of a provider failure, trimmed for one log line. */
function describeFailure(error: unknown): string {
  const status = (error as { status?: number })?.status;
  const message = error instanceof Error ? error.message : String(error);

  return `${status ? `HTTP ${status}: ` : ''}${message}`.slice(0, 240);
}
