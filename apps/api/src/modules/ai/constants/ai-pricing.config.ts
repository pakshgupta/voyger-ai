export interface AIModelPricing {
  inputPerMillionTokens: number;
  /** Input tokens served from OpenAI's prompt cache. */
  cachedInputPerMillionTokens: number;
  /** Includes reasoning tokens, which are billed as output. */
  outputPerMillionTokens: number;
}

/**
 * USD per 1 million tokens, OpenAI Standard tier (checked December 2026).
 *
 * Keys are model families: OpenAI reports dated names such as
 * `gpt-4o-2024-08-06`, which match their family by prefix (the longest
 * matching key wins, so `gpt-4o-mini-…` is not priced as `gpt-4o`).
 */
export const AI_MODEL_PRICING: Record<string, AIModelPricing> = {
  'gpt-6-luna': {
    inputPerMillionTokens: 0.1,
    cachedInputPerMillionTokens: 0.01,
    outputPerMillionTokens: 0.5,
  },
  'gpt-6.1-terra': {
    inputPerMillionTokens: 1.0,
    cachedInputPerMillionTokens: 0.05,
    outputPerMillionTokens: 5.0,
  },
  'gpt-6.1-sol': {
    inputPerMillionTokens: 2.0,
    cachedInputPerMillionTokens: 0.1,
    outputPerMillionTokens: 10.0,
  },

  // Shut down by OpenAI on 14 January 2027; kept to price older calls.
  'gpt-4o-mini': {
    inputPerMillionTokens: 0.15,
    cachedInputPerMillionTokens: 0.075,
    outputPerMillionTokens: 0.6,
  },
  'gpt-4o': {
    inputPerMillionTokens: 2.5,
    cachedInputPerMillionTokens: 1.25,
    outputPerMillionTokens: 10.0,
  },
  'gpt-4.1-mini': {
    inputPerMillionTokens: 0.4,
    cachedInputPerMillionTokens: 0.1,
    outputPerMillionTokens: 1.6,
  },
  'gpt-4.1': {
    inputPerMillionTokens: 2.0,
    cachedInputPerMillionTokens: 0.5,
    outputPerMillionTokens: 8.0,
  },
};

/** The price for a model name as OpenAI reports it, or null if unknown. */
export function pricingFor(model: string): AIModelPricing | null {
  const name = model.toLowerCase();
  const family = Object.keys(AI_MODEL_PRICING)
    .filter((key) => name === key || name.startsWith(`${key}-`))
    .sort((a, b) => b.length - a.length)[0];

  return family ? AI_MODEL_PRICING[family] : null;
}
