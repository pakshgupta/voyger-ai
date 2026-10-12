import { AITask } from '../types/ai-task.types';
import type { AIRequest } from '../types/ai.request.type';
import { AICacheKeyService } from './ai-cache-key.service';

describe('AICacheKeyService', () => {
  const service = new AICacheKeyService();
  const base: AIRequest = { systemPrompt: 's', userPrompt: 'u', model: 'm' };
  const key = (request: AIRequest, task = AITask.PLANNING) =>
    service.generate(task, request);

  it('is stable for identical requests', () => {
    expect(key(base)).toBe(key({ ...base }));
  });

  it('differs per task', () => {
    expect(key(base, AITask.PLANNING)).not.toBe(
      key(base, AITask.FINAL_RESPONSE),
    );
  });

  it('differs per user and prefixes the user scope', () => {
    const a = key({ ...base, userId: 'a' });
    const b = key({ ...base, userId: 'b' });

    expect(a).not.toBe(b);
    expect(a).toContain(':user:a:');
    expect(key(base)).toContain(':shared:');
  });

  it('differs when the prompt, messages or tools differ', () => {
    expect(key(base)).not.toBe(key({ ...base, userPrompt: 'other' }));
    expect(key({ messages: [{ role: 'user', content: 'a' }] })).not.toBe(
      key({ messages: [{ role: 'user', content: 'b' }] }),
    );
    expect(key(base)).not.toBe(
      key({
        ...base,
        tools: [{ name: 't', description: 'd', parameters: {} }],
      }),
    );
  });

  it('treats legacy prompts and equivalent messages as the same request', () => {
    expect(key(base)).toBe(
      key({
        model: 'm',
        messages: [
          { role: 'system', content: 's' },
          { role: 'user', content: 'u' },
        ],
      }),
    );
  });
});
