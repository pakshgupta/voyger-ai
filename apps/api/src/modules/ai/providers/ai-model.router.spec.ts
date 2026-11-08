import {
  AI_MODEL_CONFIG,
  OPENAI_FALLBACK,
} from '../constants/ai-models.config';
import { AITask } from '../types/ai-task.types';
import { AIModelRouter } from './ai-model.router';

describe('AIModelRouter', () => {
  const router = new AIModelRouter();

  it('has a config for every task', () => {
    for (const task of Object.values(AITask)) {
      expect(router.getConfig(task)).toBe(AI_MODEL_CONFIG[task]);
    }
  });

  it('throws for an unknown task', () => {
    expect(() => router.getConfig('nope' as AITask)).toThrow(/No AI model/);
  });

  it('routes a task to its configured primary and fallback', () => {
    const config = AI_MODEL_CONFIG[AITask.PLANNING];

    expect(router.resolveRoute({ task: AITask.PLANNING })).toEqual({
      primary: { provider: config.provider, model: config.model },
      fallback: config.fallback,
    });
  });

  it('lets request.model override only the primary model', () => {
    const route = router.resolveRoute({
      task: AITask.PLANNING,
      model: 'custom',
    });

    expect(route.primary.model).toBe('custom');
    expect(route.fallback.model).toBe(
      AI_MODEL_CONFIG[AITask.PLANNING].fallback.model,
    );
  });

  it('defaults to openai with the openai fallback model without a task', () => {
    expect(router.resolveRoute({})).toEqual({
      primary: { provider: 'openai', model: undefined },
      fallback: OPENAI_FALLBACK,
    });
  });
});
