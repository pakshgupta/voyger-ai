import { AICostService } from './ai-cost.service';

describe('AICostService', () => {
  const cost = new AICostService();

  it('prices dated model names by their family', () => {
    // 1M input at $2.50 + 1M output at $10.
    expect(
      cost.calculateCost('gpt-4o-2024-08-06', {
        inputTokens: 1_000_000,
        outputTokens: 1_000_000,
      }),
    ).toBe(12.5);
  });

  it('does not price gpt-4o-mini as gpt-4o', () => {
    expect(
      cost.calculateCost('gpt-4o-mini-2024-07-18', {
        inputTokens: 1_000_000,
        outputTokens: 0,
      }),
    ).toBe(0.15);
  });

  it('charges cached input at the cached rate', () => {
    // 600k uncached at $1 + 400k cached at $0.05 + 100k output at $5.
    expect(
      cost.calculateCost('gpt-6.1-terra', {
        inputTokens: 1_000_000,
        cachedInputTokens: 400_000,
        outputTokens: 100_000,
      }),
    ).toBeCloseTo(0.6 + 0.02 + 0.5, 8);
  });

  it('returns null for a model with no price instead of guessing', () => {
    expect(
      cost.calculateCost('some-new-model', {
        inputTokens: 10,
        outputTokens: 10,
      }),
    ).toBeNull();
  });
});
