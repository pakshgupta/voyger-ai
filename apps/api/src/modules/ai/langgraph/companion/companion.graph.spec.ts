import { HumanMessage, ToolMessage } from '@langchain/core/messages';
import { DynamicStructuredTool } from '@langchain/core/tools';
import { z } from 'zod';

import { AITask } from '../../types/ai-task.types';
import { AIRouterChatModel } from '../../langchain/chat-model/ai-router.chat-model';
import {
  createFakeProvider,
  createRequestBuilder,
  textReply,
  toolReply,
} from '../../langchain/testing/fake-provider';
import { runCompanionGraph } from './companion.graph';

const call = (
  id: string,
  name = 'echo',
  args: Record<string, unknown> = {},
) => ({
  id,
  name,
  arguments: args,
});

const setup = (script: Parameters<typeof createFakeProvider>[0]) => {
  const { provider, requests } = createFakeProvider(script);
  const model = new AIRouterChatModel({
    provider,
    requestBuilder: createRequestBuilder(),
    task: AITask.FINAL_RESPONSE,
  });
  const echo = jest.fn((input: { text?: string }) =>
    Promise.resolve(`echo:${input.text ?? ''}`),
  );
  const tools = [
    new DynamicStructuredTool({
      name: 'echo',
      description: 'Echo',
      schema: z.object({ text: z.string().optional() }),
      func: echo,
    }),
    new DynamicStructuredTool({
      name: 'fail',
      description: 'Always fails',
      schema: z.object({}),
      func: () => Promise.reject(new Error('it broke')),
    }),
  ];

  return { model, tools, requests, echo };
};

const run = (
  ctx: ReturnType<typeof setup>,
  extra: { maxRounds?: number } = {},
) =>
  runCompanionGraph({
    model: ctx.model,
    tools: ctx.tools,
    messages: [new HumanMessage('go')],
    ...extra,
  });

const toolMessages = (messages: Awaited<ReturnType<typeof run>>['messages']) =>
  messages.filter((m): m is ToolMessage => m.type === 'tool');

describe('runCompanionGraph', () => {
  it('returns the answer directly when no tool is needed', async () => {
    const ctx = setup([textReply('just chat')]);

    const result = await run(ctx);

    expect(result).toMatchObject({ text: 'just chat', toolCallCount: 0 });
    expect(ctx.requests).toHaveLength(1);
  });

  it('runs requested tools in parallel and feeds results back', async () => {
    const ctx = setup([
      toolReply(
        call('a', 'echo', { text: 'one' }),
        call('b', 'echo', { text: 'two' }),
      ),
      textReply('done'),
    ]);

    const result = await run(ctx);

    expect(result.text).toBe('done');
    expect(result.toolCallCount).toBe(2);
    expect(
      toolMessages(result.messages).map((m) => [m.tool_call_id, m.content]),
    ).toEqual([
      ['a', 'echo:one'],
      ['b', 'echo:two'],
    ]);
    expect(ctx.requests[1].messages?.map((m) => m.role)).toEqual([
      'user',
      'assistant',
      'tool',
      'tool',
    ]);
  });

  it('reports tool failures and unknown tools to the model as errors', async () => {
    const ctx = setup([
      toolReply(call('a', 'fail'), call('b', 'nope')),
      textReply('sorry'),
    ]);

    const result = await run(ctx);
    const [failed, unknown] = toolMessages(result.messages);

    expect(failed).toMatchObject({ status: 'error', content: 'it broke' });
    expect(unknown).toMatchObject({ status: 'error' });
    expect(unknown.content).toContain('Unknown tool "nope"');
    expect(result.text).toBe('sorry');
  });

  it('answers every call even when a step exceeds the per-step cap', async () => {
    const calls = Array.from({ length: 12 }, (_, i) => call(`c${i}`));
    const ctx = setup([toolReply(...calls), textReply('ok')]);

    const result = await run(ctx);
    const results = toolMessages(result.messages);

    expect(results).toHaveLength(12);
    expect(results.filter((m) => m.status === 'error')).toHaveLength(2);
    expect(ctx.echo).toHaveBeenCalledTimes(10);
  });

  it('stops after the round limit and asks for a final answer', async () => {
    const ctx = setup([
      toolReply(call('1')),
      toolReply(call('2')),
      textReply('final'),
    ]);

    const result = await run(ctx, { maxRounds: 2 });

    expect(result.text).toBe('final');
    expect(ctx.requests).toHaveLength(3);
    expect(ctx.requests[2].messages?.at(-1)).toMatchObject({
      role: 'user',
      content: expect.stringContaining('tool limit') as string,
    });
  });
});
