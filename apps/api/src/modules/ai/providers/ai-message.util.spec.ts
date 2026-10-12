import type { AIRequest } from '../types/ai.request.type';
import { resolveConversation } from './ai-message.util';

const tools = [{ name: 'search', description: 'd', parameters: {} }];
const call = { id: 'c1', name: 'search', arguments: { q: 'x' } };

describe('resolveConversation', () => {
  it('falls back to systemPrompt/userPrompt', () => {
    expect(resolveConversation({ systemPrompt: 's', userPrompt: 'u' })).toEqual(
      { system: 's', messages: [{ role: 'user', content: 'u' }] },
    );
  });

  it('prefers messages and merges system content', () => {
    const result = resolveConversation({
      systemPrompt: 'a',
      userPrompt: 'ignored',
      messages: [
        { role: 'system', content: 'b' },
        { role: 'user', content: 'hi' },
      ],
    });

    expect(result.system).toBe('a\n\nb');
    expect(result.messages).toEqual([{ role: 'user', content: 'hi' }]);
  });

  it('accepts a complete tool-call round trip', () => {
    const request: AIRequest = {
      tools,
      messages: [
        { role: 'user', content: 'find' },
        { role: 'assistant', content: '', toolCalls: [call] },
        { role: 'tool', toolCallId: 'c1', content: '{"ok":true}' },
      ],
    };

    expect(resolveConversation(request).messages).toHaveLength(3);
  });

  it.each<[string, AIRequest]>([
    ['no content at all', { systemPrompt: 's' }],
    [
      'orphan tool result',
      { messages: [{ role: 'tool', toolCallId: 'x', content: '' }] },
    ],
    [
      'unanswered tool call',
      {
        tools,
        messages: [
          { role: 'user', content: 'u' },
          { role: 'assistant', content: '', toolCalls: [call] },
        ],
      },
    ],
    [
      'tool call interrupted by a user turn',
      {
        tools,
        messages: [
          { role: 'assistant', content: '', toolCalls: [call] },
          { role: 'user', content: 'u' },
        ],
      },
    ],
    [
      'tool calls without tools',
      {
        messages: [
          { role: 'user', content: 'u' },
          { role: 'assistant', content: '', toolCalls: [call] },
          { role: 'tool', toolCallId: 'c1', content: 'r' },
        ],
      },
    ],
  ])('rejects %s as an invalid request', (_name, request) => {
    expect(() => resolveConversation(request)).toThrow(/invalid request/i);
  });
});
