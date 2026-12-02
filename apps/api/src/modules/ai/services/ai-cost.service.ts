import { Injectable } from '@nestjs/common';

import { pricingFor } from '../constants/ai-pricing.config';

export interface AITokenCounts {
  inputTokens: number;
  /** Part of `inputTokens` served from the prompt cache. */
  cachedInputTokens?: number;
  /** Includes reasoning tokens. */
  outputTokens: number;
}

@Injectable()
export class AICostService {
  /** USD, or null when the model has no price configured (don't guess). */
  calculateCost(model: string, tokens: AITokenCounts): number | null {
    const pricing = pricingFor(model);

    if (!pricing) {
      return null;
    }

    const cached = Math.min(tokens.cachedInputTokens ?? 0, tokens.inputTokens);
    const uncached = tokens.inputTokens - cached;

    const usd =
      (uncached * pricing.inputPerMillionTokens +
        cached * pricing.cachedInputPerMillionTokens +
        tokens.outputTokens * pricing.outputPerMillionTokens) /
      1_000_000;

    return Number(usd.toFixed(8));
  }
}
