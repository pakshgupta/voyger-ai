import {
  AIMessage,
  HumanMessage,
  SystemMessage,
  ToolMessage,
} from '@langchain/core/messages';
import { DynamicStructuredTool } from '@langchain/core/tools';
import { z } from 'zod';

import { AITask } from '../../types/ai-task.types';
import {
  createFakeProvider,
  createRequestBuilder,
  textReply,
  toolReply,
} from '../testing/fake-provider';
import { AIRouterChatModel } from './ai-router.chat-model';

const makeModel = (script = [textReply('hello')]) => {
  const { provider, requests } = createFakeProvider(script);
  const model = new AIRouterChatModel({
    provider,
    requestBuilder: createRequestBuilder(),
    task: AITask.FINAL_RESPONSE,
    userId: 'u1',
    requestId: 'conv-1',
  });

  return { model, provider, requests };
};

const searchTool = new DynamicStructuredTool({
  name: 'search',
  description: 'Search things',
  schema: z.object({ q: z.string() }),
  func: () => Promise.resolve('ok'),
});

describe('AIRouterChatModel', () => {
  it('sends messages through the router with task settings and identity', async () => {
    const { model, requests } = makeModel();

    const reply = await model.invoke([
      new SystemMessage('be brief'),
      new HumanMessage('hi'),
    ]);

    expect(reply.content).toBe('hello');
    expect(requests[0]).toMatchObject({
      task: AITask.FINAL_RESPONSE,
      userId: 'u1',
      requestId: 'conv-1',
      messages: [
        { role: 'system', content: 'be brief' },
        { role: 'user', content: 'hi' },
      ],
    });
    expect(requests[0].model).toBeDefined();
    expect(requests[0].tools).toBeUndefined();
  });

  it('exposes usage and provider metadata on the reply', async () => {
    const { model } = makeModel();

    const reply = await model.invoke('hi');

    expect(reply.usage_metadata).toEqual({
      input_tokens: 1,
      output_tokens: 1,
      total_tokens: 2,
    });
    expect(reply.response_metadata).toMatchObject({ provider: 'fake' });
  });

  it('binds tools as JSON-schema definitions and returns tool calls', async () => {
    const { model, requests } = makeModel([
      toolReply({ id: 'c1', name: 'search', arguments: { q: 'x' } }),
    ]);

    const reply = await model.bindTools([searchTool]).invoke('find x');

    expect(requests[0].tools).toEqual([
      {
        name: 'search',
        description: 'Search things',
        parameters: expect.objectContaining({
          type: 'object',
          properties: { q: { type: 'string' } },
        }) as unknown,
      },
    ]);
    expect(requests[0].tools?.[0].parameters).not.toHaveProperty('$schema');
    expect(reply.tool_calls).toEqual([
      { type: 'tool_call', id: 'c1', name: 'search', args: { q: 'x' } },
    ]);
  });

  it('maps assistant tool calls and tool results back to the contract', async () => {
    const { model, requests } = makeModel();

    await model.bindTools([searchTool]).invoke([
      new HumanMessage('find x'),
      new AIMessage({
        content: '',
        tool_calls: [{ id: 'c1', name: 'search', args: { q: 'x' } }],
      }),
      new ToolMessage({
        tool_call_id: 'c1',
        content: 'boom',
        status: 'error',
      }),
    ]);

    expect(requests[0].messages).toEqual([
      { role: 'user', content: 'find x' },
      {
        role: 'assistant',
        content: '',
        toolCalls: [{ id: 'c1', name: 'search', arguments: { q: 'x' } }],
      },
      { role: 'tool', toolCallId: 'c1', content: 'boom', isError: true },
    ]);
  });

  it('routes structured output through the provider with the task', async () => {
    const { model, provider, requests } = makeModel();
    provider.structuredOutput.mockImplementation(
      (request: unknown): Promise<unknown> => {
        requests.push(request as (typeof requests)[number]);

        return Promise.resolve({ answer: 'yes' });
      },
    );
    const schema = z.object({ answer: z.string() });

    const result = await model.structured(schema).invoke('question');

    expect(result).toEqual({ answer: 'yes' });
    expect(provider.structuredOutput).toHaveBeenCalledWith(
      expect.objectContaining({
        task: AITask.FINAL_RESPONSE,
        userId: 'u1',
        messages: [{ role: 'user', content: 'question' }],
      }),
      schema,
    );
    expect(provider.chat).not.toHaveBeenCalled();
  });
});
