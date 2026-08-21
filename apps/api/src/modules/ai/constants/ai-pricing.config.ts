export interface AIModelPricing {
  inputPerMillionTokens: number;
  outputPerMillionTokens: number;
}

/**
 * Prices are expressed as USD per 1 million tokens.
 *
 * Keep pricing in one place so it can be updated
 * without changing provider or agent code.
 */
export const AI_MODEL_PRICING: Record<string, AIModelPricing> = {
  'gpt-4o-mini': {
    inputPerMillionTokens: 0.15,
    outputPerMillionTokens: 0.6,
  },

  'gpt-4o': {
    inputPerMillionTokens: 2.5,
    outputPerMillionTokens: 10.0,
  },

  'claude-sonnet-4-20250514': {
    inputPerMillionTokens: 3.0,
    outputPerMillionTokens: 15.0,
  },
};
