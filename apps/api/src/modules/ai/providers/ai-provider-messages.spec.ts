import { ConfigService } from '@nestjs/config';

import type { AIRequest } from '../types/ai.request.type';
import { AnthropicProvider } from './anthropic.provider';
import { OpenAIProvider } from './openai.provider';

const config = (values: Record<string, string>) =>
  ({
    get: (key: string) => values[key],
    getOrThrow: (key: string) => values[key],
  }) as unknown as ConfigService;

const request: AIRequest = {
  systemPrompt: 'be brief',
  tools: [
    { name: 'search', description: 'find', parameters: { type: 'object' } },
  ],
  messages: [
    { role: 'user', content: 'find x' },
    {
      role: 'assistant',
      content: 'ok',
      toolCalls: [
        { id: 'c1', name: 'search', arguments: { q: 'x' } },
        { id: 'c2', name: 'search', arguments: { q: 'y' } },
      ],
    },
    { role: 'tool', toolCallId: 'c1', content: 'r1' },
    { role: 'tool', toolCallId: 'c2', content: 'boom', isError: true },
  ],
};

describe('OpenAIProvider messages', () => {
  it('maps the contract to Responses API items and parses tool calls', async () => {
    const provider = new OpenAIProvider(config({ OPENAI_API_KEY: 'k' }));
    const create = jest.fn().mockResolvedValue({
      output_text: '',
      status: 'completed',
      output: [
        {
          type: 'function_call',
          call_id: 'c3',
          name: 'search',
          arguments: '{"q":"z"}',
        },
      ],
      usage: { input_tokens: 1, output_tokens: 2, total_tokens: 3 },
    });
    (provider as unknown as { client: unknown }).client = {
      responses: { create },
    };

    const response = await provider.chat(request);
    const args = (create.mock.calls as unknown[][])[0][0] as {
      input: unknown[];
      tools: unknown[];
    };

    expect(args.input).toEqual([
      { role: 'system', content: 'be brief' },
      { role: 'user', content: 'find x' },
      { role: 'assistant', content: 'ok' },
      {
        type: 'function_call',
        call_id: 'c1',
        name: 'search',
        arguments: '{"q":"x"}',
      },
      {
        type: 'function_call',
        call_id: 'c2',
        name: 'search',
        arguments: '{"q":"y"}',
      },
      { type: 'function_call_output', call_id: 'c1', output: 'r1' },
      { type: 'function_call_output', call_id: 'c2', output: 'Error: boom' },
    ]);
    expect(args.tools).toHaveLength(1);
    expect(response.toolCalls).toEqual([
      { id: 'c3', name: 'search', arguments: { q: 'z' } },
    ]);
  });

  it('keeps the legacy prompt path working', async () => {
    const provider = new OpenAIProvider(config({ OPENAI_API_KEY: 'k' }));
    const create = jest.fn().mockResolvedValue({
      output_text: 'hi',
      status: 'completed',
      output: [],
    });
    (provider as unknown as { client: unknown }).client = {
      responses: { create },
    };

    const response = await provider.chat({
      systemPrompt: 's',
      userPrompt: 'u',
    });
    const args = (create.mock.calls as unknown[][])[0][0] as {
      input: unknown[];
    };

    expect(args.input).toEqual([
      { role: 'system', content: 's' },
      { role: 'user', content: 'u' },
    ]);
    expect(response.toolCalls).toBeUndefined();
  });
});

describe('AnthropicProvider messages', () => {
  it('merges tool results into one user turn and parses tool_use', async () => {
    const provider = new AnthropicProvider(config({ ANTHROPIC_API_KEY: 'k' }));
    const create = jest.fn().mockResolvedValue({
      content: [
        { type: 'text', text: 'done' },
        { type: 'tool_use', id: 't1', name: 'search', input: { q: 'z' } },
      ],
      stop_reason: 'tool_use',
      usage: { input_tokens: 1, output_tokens: 2 },
    });
    (provider as unknown as { client: unknown }).client = {
      messages: { create },
    };

    const response = await provider.chat(request);
    const args = (create.mock.calls as unknown[][])[0][0] as {
      system: string;
      messages: unknown[];
      tools: unknown[];
    };

    expect(args.system).toBe('be brief');
    expect(args.messages).toEqual([
      { role: 'user', content: [{ type: 'text', text: 'find x' }] },
      {
        role: 'assistant',
        content: [
          { type: 'text', text: 'ok' },
          { type: 'tool_use', id: 'c1', name: 'search', input: { q: 'x' } },
          { type: 'tool_use', id: 'c2', name: 'search', input: { q: 'y' } },
        ],
      },
      {
        role: 'user',
        content: [
          { type: 'tool_result', tool_use_id: 'c1', content: 'r1' },
          {
            type: 'tool_result',
            tool_use_id: 'c2',
            content: 'boom',
            is_error: true,
          },
        ],
      },
    ]);
    expect(args.tools).toEqual([
      { name: 'search', description: 'find', input_schema: { type: 'object' } },
    ]);
    expect(response.content).toBe('done');
    expect(response.toolCalls).toEqual([
      { id: 't1', name: 'search', arguments: { q: 'z' } },
    ]);
  });
});
