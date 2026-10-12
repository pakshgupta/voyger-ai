import { AIContextBudgetService } from '../../services/ai-context-budget.service';
import { AIModelRouter } from '../../providers/ai-model.router';
import type { AIProvider } from '../../providers/ai-provider.interface';
import { AIRequestBuilder } from '../../providers/ai-request.builder';
import type { AIToolCall } from '../../types/ai-message.type';
import type { AIRequest } from '../../types/ai.request.type';
import type { AIResponse } from '../../types/ai.response.type';

export const textReply = (content: string): AIResponse => ({
  content,
  provider: 'fake',
  model: 'fake-model',
  usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
});

export const toolReply = (...toolCalls: AIToolCall[]): AIResponse => ({
  ...textReply(''),
  toolCalls,
});

/** Provider that replays scripted chat responses and records requests. */
export function createFakeProvider(script: AIResponse[] = []) {
  const queue = [...script];
  const requests: AIRequest[] = [];

  const provider = {
    chat: jest.fn((request: AIRequest): Promise<AIResponse> => {
      requests.push(request);
      const next = queue.shift();

      return next
        ? Promise.resolve(next)
        : Promise.reject(new Error('fake provider script exhausted'));
    }),
    structuredOutput: jest.fn(),
  } satisfies AIProvider;

  return { provider, requests };
}

export const createRequestBuilder = () =>
  new AIRequestBuilder(new AIContextBudgetService(), new AIModelRouter());
