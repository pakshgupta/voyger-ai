import { AITask } from '../types/ai-task.types';
import { isReasoningModel, samplingParams } from './openai.provider';

describe('samplingParams', () => {
  it('tells reasoning models from older ones', () => {
    expect(isReasoningModel('gpt-6-luna')).toBe(true);
    expect(isReasoningModel('gpt-6.1-terra-2026-10-01')).toBe(true);
    expect(isReasoningModel('o3')).toBe(true);
    expect(isReasoningModel('gpt-4o')).toBe(false);
    expect(isReasoningModel('gpt-4.1-mini')).toBe(false);
  });

  // GPT-6 answers 400 "temperature is not supported" while reasoning.
  it('never sends temperature to a GPT-6 model that is reasoning', () => {
    expect(
      samplingParams('gpt-6.1-terra', {
        temperature: 0.2,
        reasoningEffort: 'low',
        task: AITask.PLANNING,
      }),
    ).toEqual({
      reasoning: { effort: 'low' },
      prompt_cache_key: 'voyager-planning',
    });
  });

  it('keeps temperature when reasoning is off', () => {
    expect(
      samplingParams('gpt-6-luna', {
        temperature: 0.3,
        reasoningEffort: 'none',
      }),
    ).toEqual({ reasoning: { effort: 'none' }, temperature: 0.3 });
  });

  it('never sends reasoning to older models', () => {
    expect(
      samplingParams('gpt-4o', { temperature: 0.3, reasoningEffort: 'low' }),
    ).toEqual({ temperature: 0.3 });
  });
});
