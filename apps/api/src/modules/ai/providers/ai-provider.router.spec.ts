import { z } from 'zod';

import { AIProviderUnavailableException } from '../errors/ai-provider-unavailable.exception';
import { AIRateLimitError } from '../errors/ai-rate-limit.error';
import { AICacheKeyService } from '../services/ai-cache-key.service';
import { AICachePolicyService } from '../services/ai-cache-policy.service';
import { AICacheService } from '../services/ai-cache.service';
import { AIFailureClassifierService } from '../services/ai-failure-classifier.service';
import { AIFailurePolicyService } from '../services/ai-failure-policy.service';
import { AIRateLimitService } from '../services/ai-rate-limit.service';
import { AIRetryService } from '../services/ai-retry.service';
import { AIUsageService } from '../services/ai-usage.service';
import { AITask } from '../types/ai-task.types';
import type { AIRequest } from '../types/ai.request.type';
import type { AIResponse } from '../types/ai.response.type';
import { AIModelRouter } from './ai-model.router';
import { AIProviderRouter } from './ai-provider.router';

const okResponse = (provider: string, model: string): AIResponse => ({
  content: `from ${provider}`,
  provider,
  model,
  usage: { inputTokens: 1, outputTokens: 2, totalTokens: 3 },
});

const makeProvider = (name: string) => ({
  chat: jest.fn((request: AIRequest): Promise<AIResponse> =>
    Promise.resolve(okResponse(name, request.model ?? 'default')),
  ),
  structuredOutput: jest.fn(),
  structuredOutputWithUsage: jest.fn((request: AIRequest) =>
    Promise.resolve({
      data: { answer: name },
      usage: {
        provider: name,
        model: request.model ?? 'default',
        inputTokens: 1,
        outputTokens: 2,
        totalTokens: 3,
      },
    }),
  ),
});

const request = (overrides: Partial<AIRequest> = {}): AIRequest => ({
  systemPrompt: 'sys',
  userPrompt: 'hello',
  task: AITask.SIMPLE_CHAT,
  ...overrides,
});

describe('AIProviderRouter', () => {
  let openai: ReturnType<typeof makeProvider>;
  let usage: { recordSuccess: jest.Mock; recordFailure: jest.Mock };
  let rateLimit: AIRateLimitService;
  let retry: AIRetryService;
  let cachePolicy: AICachePolicyService;
  let cache: { get: jest.Mock; set: jest.Mock };
  let router: AIProviderRouter;
  const modelRouter = new AIModelRouter();

  beforeEach(() => {
    openai = makeProvider('openai');
    usage = { recordSuccess: jest.fn(), recordFailure: jest.fn() };
    rateLimit = new AIRateLimitService();
    retry = new AIRetryService();
    jest
      .spyOn(retry as unknown as { sleep: () => Promise<void> }, 'sleep')
      .mockResolvedValue(undefined);
    cachePolicy = new AICachePolicyService();
    cache = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue(undefined),
    };

    router = new AIProviderRouter(
      openai,
      modelRouter,
      usage as unknown as AIUsageService,
      retry,
      rateLimit,
      cache as unknown as AICacheService,
      new AICacheKeyService(),
      cachePolicy,
      new AIFailurePolicyService(new AIFailureClassifierService()),
    );
  });

  describe('routing', () => {
    it('uses the primary provider and the task model', async () => {
      const response = await router.chat(request());

      expect(response.provider).toBe('openai');
      expect(openai.chat).toHaveBeenCalledWith(
        expect.objectContaining({
          model: modelRouter.getConfig(AITask.SIMPLE_CHAT).model,
        }),
      );
      expect(openai.chat).toHaveBeenCalledTimes(1);
      expect(usage.recordSuccess).toHaveBeenCalledTimes(1);
    });

    it('rejects a request with neither messages nor userPrompt', async () => {
      await expect(
        router.chat({ task: AITask.SIMPLE_CHAT, systemPrompt: 's' }),
      ).rejects.toThrow(/invalid request/i);

      expect(openai.chat).not.toHaveBeenCalled();
      expect(rateLimit.getStatus().concurrentRequests).toBe(0);
    });
  });

  describe('retry', () => {
    it('retries a transient error on the primary before succeeding', async () => {
      openai.chat
        .mockRejectedValueOnce(new Error('503 temporarily unavailable'))
        .mockRejectedValueOnce(new Error('network socket hang up'));

      const response = await router.chat(request());

      expect(response.provider).toBe('openai');
      expect(openai.chat).toHaveBeenCalledTimes(3);
    });

    it('does not retry a non-retryable error', async () => {
      openai.chat.mockRejectedValue(new Error('400 bad request'));

      await expect(router.chat(request())).rejects.toThrow('400 bad request');

      expect(openai.chat).toHaveBeenCalledTimes(1);
    });
  });

  describe('fallback', () => {
    const config = () => modelRouter.getConfig(AITask.SIMPLE_CHAT);
    /** The primary model is down; the fallback model answers. */
    const primaryDown = (mock: jest.Mock) =>
      mock.mockImplementation((routed: AIRequest) =>
        routed.model === config().model
          ? Promise.reject(new Error('503 temporarily unavailable'))
          : Promise.resolve(okResponse('openai', routed.model ?? 'default')),
      );

    it('falls back to the fallback model after retries are exhausted', async () => {
      primaryDown(openai.chat);

      const response = await router.chat(request());

      expect(openai.chat).toHaveBeenCalledTimes(4);
      expect(response.model).toBe(config().fallback.model);
      expect(usage.recordFailure).toHaveBeenCalledWith(
        expect.objectContaining({ model: config().model }),
      );
      expect(usage.recordSuccess).toHaveBeenCalledWith(
        expect.objectContaining({ model: config().fallback.model }),
      );
    });

    it('never forwards a custom primary model id to the fallback', async () => {
      openai.chat
        .mockRejectedValueOnce(new Error('503 temporarily unavailable'))
        .mockRejectedValueOnce(new Error('503 temporarily unavailable'))
        .mockRejectedValueOnce(new Error('503 temporarily unavailable'));

      await router.chat(request({ task: undefined, model: 'gpt-custom' }));

      const forwarded = openai.chat.mock.calls[3][0];

      expect(forwarded.model).not.toBe('gpt-custom');
    });

    it('does not fall back on a non-fallbackable error', async () => {
      openai.chat.mockRejectedValue(new Error('invalid request: bad schema'));

      await expect(router.chat(request())).rejects.toThrow('invalid request');

      expect(openai.chat).toHaveBeenCalledTimes(1);
    });

    it('throws AIProviderUnavailableException when both models fail', async () => {
      openai.chat.mockRejectedValue(new Error('503 temporarily unavailable'));

      await expect(router.chat(request())).rejects.toBeInstanceOf(
        AIProviderUnavailableException,
      );

      expect(usage.recordFailure).toHaveBeenCalledTimes(2);
      expect(rateLimit.getStatus().concurrentRequests).toBe(0);
    });

    it('falls back for structured output too', async () => {
      openai.structuredOutputWithUsage.mockImplementation(
        (routed: AIRequest) =>
          routed.model === config().model
            ? Promise.reject(new Error('503 temporarily unavailable'))
            : Promise.resolve({
                data: { answer: routed.model ?? 'default' },
                usage: {
                  provider: 'openai',
                  model: routed.model ?? 'default',
                  inputTokens: 1,
                  outputTokens: 2,
                  totalTokens: 3,
                },
              }),
      );

      const result = await router.structuredOutput(
        request(),
        z.object({ answer: z.string() }),
      );

      expect(result).toEqual({ answer: config().fallback.model });
    });
  });

  describe('rate limit', () => {
    it('surfaces a user limit error without calling or falling back', async () => {
      jest.spyOn(rateLimit, 'checkUserLimit').mockImplementation(() => {
        throw new AIRateLimitError();
      });

      await expect(
        router.chat(request({ userId: 'u1' })),
      ).rejects.toBeInstanceOf(AIRateLimitError);

      expect(openai.chat).not.toHaveBeenCalled();
      expect(usage.recordFailure).not.toHaveBeenCalled();
      expect(rateLimit.getStatus().concurrentRequests).toBe(0);
    });

    it('surfaces a concurrency limit error without calling providers', async () => {
      jest.spyOn(rateLimit, 'acquireConcurrencySlot').mockImplementation(() => {
        throw new AIRateLimitError('busy');
      });

      await expect(router.chat(request())).rejects.toBeInstanceOf(
        AIRateLimitError,
      );

      expect(openai.chat).not.toHaveBeenCalled();
    });

    it('counts a fallback as one request against the user quota', async () => {
      const check = jest.spyOn(rateLimit, 'checkUserLimit');
      openai.chat
        .mockRejectedValueOnce(new Error('503 temporarily unavailable'))
        .mockRejectedValueOnce(new Error('503 temporarily unavailable'))
        .mockRejectedValueOnce(new Error('503 temporarily unavailable'));

      await router.chat(request({ userId: 'u1' }));

      expect(check).toHaveBeenCalledTimes(1);
    });

    it('releases the concurrency slot after success and failure', async () => {
      await router.chat(request());
      expect(rateLimit.getStatus().concurrentRequests).toBe(0);

      openai.chat.mockRejectedValue(new Error('400 bad request'));
      await expect(router.chat(request())).rejects.toThrow();
      expect(rateLimit.getStatus().concurrentRequests).toBe(0);
    });
  });

  describe('structured output cache', () => {
    const schema = z.object({ answer: z.string() });

    beforeEach(() => {
      jest.spyOn(cachePolicy, 'shouldCache').mockReturnValue(true);
      jest.spyOn(cachePolicy, 'getTtl').mockReturnValue(60);
    });

    it('returns a cache hit without calling a provider', async () => {
      cache.get.mockResolvedValue({ answer: 'cached' });

      await expect(router.structuredOutput(request(), schema)).resolves.toEqual(
        { answer: 'cached' },
      );

      expect(openai.structuredOutputWithUsage).not.toHaveBeenCalled();
    });

    it('stores results under a task- and user-scoped key', async () => {
      await router.structuredOutput(request({ userId: 'u1' }), schema);

      const [key] = cache.set.mock.calls[0] as [string];

      expect(key).toMatch(
        new RegExp(`^ai:v\\d+:${AITask.SIMPLE_CHAT}:user:u1:`),
      );
    });

    it('does not share a key between users', async () => {
      await router.structuredOutput(request({ userId: 'u1' }), schema);
      await router.structuredOutput(request({ userId: 'u2' }), schema);

      const keys = cache.set.mock.calls.map((call: unknown[]) => call[0]);

      expect(new Set(keys).size).toBe(2);
    });
  });
});
