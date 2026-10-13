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
import { RecommendationAgent } from './recommendation/recommendation.agent';
import { ReflectionAgent } from './reflection/reflection.agent';
import { TravelDNAAgent } from './travelDna/travelDna.agent';
import type { TripService } from 'src/modules/trip/trip.service';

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
      currency: 'USD',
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

const ensureTripOwner = jest.fn().mockResolvedValue({
  title: 'Rome',
  startDate: new Date('2027-01-01'),
  endDate: new Date('2027-01-03'),
  totalDays: 3,
  totalActivities: 4,
  totalTravelers: 2,
});
const tripService = { ensureTripOwner } as unknown as TripService;

describe('ReflectionAgent', () => {
  const tripId = '687123456789abcdef123456';

  it('reflects on an owned trip through structured output', async () => {
    const { provider, factory } = setup([]);
    const output = {
      title: 'Rome',
      summary: 's',
      mood: 'CULTURAL',
      highlights: [],
      recommendations: [],
      observations: [],
    };
    provider.structuredOutput.mockResolvedValue(output);
    const agent = new ReflectionAgent(promptBuilder, factory, tripService);

    const result = await agent.execute('u1', { tripId, notes: 'Loved it' });

    expect(result).toBe(output);
    expect(ensureTripOwner).toHaveBeenCalledWith(tripId, 'u1');
    // The mocked builder ignores its input, so check what the agent asked for.
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(promptBuilder.build).toHaveBeenLastCalledWith(
      expect.objectContaining({
        userPrompt: expect.stringContaining('Loved it') as string,
      }),
    );
  });

  it("does not call the model when the trip isn't the caller's", async () => {
    const { provider, factory } = setup([]);
    ensureTripOwner.mockRejectedValueOnce(new Error('Trip not found'));
    const agent = new ReflectionAgent(promptBuilder, factory, tripService);

    await expect(agent.execute('u2', { tripId, notes: 'x' })).rejects.toThrow(
      'Trip not found',
    );
    expect(provider.structuredOutput).not.toHaveBeenCalled();
  });
});

describe('TravelDNAAgent', () => {
  it('dedupes categories and clamps scores', async () => {
    const { provider, factory } = setup([]);
    provider.structuredOutput.mockResolvedValue({
      traits: [
        { category: 'food', score: 140, evidence: 'a' },
        { category: 'food', score: 10, evidence: 'dup' },
        { category: 'nature', score: -5, evidence: 'b' },
        { category: 'culture', score: 61.6, evidence: 'c' },
      ],
    });
    const agent = new TravelDNAAgent(promptBuilder, factory);

    const result = await agent.execute('u1');

    expect(result.traits.map((t) => [t.category, t.score])).toEqual([
      ['food', 100],
      ['nature', 0],
      ['culture', 62],
    ]);
  });
});

describe('RecommendationAgent', () => {
  const item = (title: string, score: number) => ({
    type: 'activity',
    title,
    description: 'd',
    reason: 'r',
    score,
    estimatedPrice: null,
  });

  it('ranks by score, clamps and honors the limit', async () => {
    const { provider, factory } = setup([]);
    provider.structuredOutput.mockResolvedValue({
      recommendations: [item('low', 0.2), item('top', 1.4), item('mid', 0.6)],
    });
    const agent = new RecommendationAgent(promptBuilder, factory, tripService);

    const result = await agent.execute('u1', { limit: 2 });

    expect(result.recommendations.map((r) => [r.title, r.score])).toEqual([
      ['top', 1],
      ['mid', 0.6],
    ]);
  });

  it('checks trip ownership only when a trip is referenced', async () => {
    const { provider, factory } = setup([]);
    provider.structuredOutput.mockResolvedValue({ recommendations: [] });
    ensureTripOwner.mockClear();
    const agent = new RecommendationAgent(promptBuilder, factory, tripService);

    await agent.execute('u1', { limit: 5 });
    expect(ensureTripOwner).not.toHaveBeenCalled();

    await agent.execute('u1', { limit: 5, tripId: '687123456789abcdef123456' });
    expect(ensureTripOwner).toHaveBeenCalledTimes(1);
  });
});
