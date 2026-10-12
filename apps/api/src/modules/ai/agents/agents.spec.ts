import { DynamicStructuredTool } from '@langchain/core/tools';
import { z } from 'zod';

import { AIRouterChatModel } from '../langchain/chat-model/ai-router.chat-model';
import type { LangChainChatModelFactory } from '../langchain/chat-model/langchain-chat-model.factory';
import type { LangChainToolAdapter } from '../langchain/tools/langchain-tool.adapter';
import {
  createFakeProvider,
  createRequestBuilder,
  textReply,
  toolReply,
} from '../langchain/testing/fake-provider';
import type { PromptBuilder } from '../prompts/prompt.builder';
import { AITask } from '../types/ai-task.types';
import { CompanionAgent } from './companion/companion.agent';
import { PlannerAgent } from './planner/planner.agent';

const promptBuilder = {
  build: jest.fn().mockResolvedValue({
    systemPrompt: 'SYSTEM',
    userPrompt: 'USER',
  }),
} as unknown as PromptBuilder;

const setup = (script: Parameters<typeof createFakeProvider>[0]) => {
  const { provider, requests } = createFakeProvider(script);
  const created: unknown[] = [];
  const factory = {
    create: (options: {
      task: AITask;
      userId?: string;
      requestId?: string;
    }) => {
      created.push(options);

      return new AIRouterChatModel({
        provider,
        requestBuilder: createRequestBuilder(),
        ...options,
      });
    },
  } as unknown as LangChainChatModelFactory;

  return { provider, requests, created, factory };
};

describe('CompanionAgent', () => {
  const lookup = jest.fn().mockResolvedValue('{"trips":3}');
  const toolAdapter = {
    createTools: jest.fn().mockReturnValue([
      new DynamicStructuredTool({
        name: 'trip',
        description: 'Trips',
        schema: z.object({}),
        func: lookup,
      }),
    ]),
  } as unknown as LangChainToolAdapter;

  it('answers conversationally without tools', async () => {
    const { factory, requests, created } = setup([textReply('Hello traveler')]);
    const agent = new CompanionAgent(promptBuilder, factory, toolAdapter);

    const response = await agent.execute('u1', {
      message: 'hi',
      conversationId: 'c1',
    });

    expect(response).toEqual({
      message: 'Hello traveler',
      conversationId: 'c1',
    });
    expect(created[0]).toEqual({
      task: AITask.FINAL_RESPONSE,
      userId: 'u1',
      requestId: 'c1',
    });
    expect(requests[0].messages?.[0]).toMatchObject({
      role: 'system',
      content: expect.stringContaining('SYSTEM') as string,
    });
    expect(requests[0].tools?.map((t) => t.name)).toEqual(['trip']);
  });

  it('calls a tool and answers from its result', async () => {
    const { factory } = setup([
      toolReply({ id: 't1', name: 'trip', arguments: {} }),
      textReply('You have 3 trips'),
    ]);
    const agent = new CompanionAgent(promptBuilder, factory, toolAdapter);

    const response = await agent.execute('u1', { message: 'my trips?' });

    expect(lookup).toHaveBeenCalled();
    expect(response.message).toBe('You have 3 trips');
  });

  it('falls back to a message when the model returns no text', async () => {
    const { factory } = setup([textReply('   ')]);
    const agent = new CompanionAgent(promptBuilder, factory, toolAdapter);

    const response = await agent.execute('u1', { message: 'hi' });

    expect(response.message.length).toBeGreaterThan(0);
  });
});

describe('PlannerAgent', () => {
  it('produces the plan through structured output on the planning task', async () => {
    const { provider, factory, created } = setup([]);
    const plan = {
      tripTitle: 'Rome',
      destination: 'Rome',
      summary: 's',
      itinerary: [],
      travelTips: [],
      packingHighlights: [],
    };
    provider.structuredOutput.mockResolvedValue(plan);
    const agent = new PlannerAgent(promptBuilder, factory);

    const result = await agent.execute('u1', {
      destination: 'Rome',
      startDate: '2026-01-01',
      endDate: '2026-01-03',
      travelers: 1,
      interests: [],
    });

    expect(result).toBe(plan);
    expect(created[0]).toEqual({ task: AITask.PLANNING, userId: 'u1' });
    expect(provider.structuredOutput).toHaveBeenCalledWith(
      expect.objectContaining({
        task: AITask.PLANNING,
        messages: [
          { role: 'system', content: 'SYSTEM' },
          { role: 'user', content: 'USER' },
        ],
      }),
      expect.anything(),
    );
    expect(provider.chat).not.toHaveBeenCalled();
  });
});
