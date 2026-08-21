import { Injectable } from '@nestjs/common';

import { AI_MODEL_PRICING } from '../constants/ai-pricing.config';

@Injectable()
export class AICostService {
  calculateCost(
    model: string,
    inputTokens: number,
    outputTokens: number,
  ): number {
    const pricing = AI_MODEL_PRICING[model];

    /**
     * If pricing is not configured,
     * don't guess.
     *
     * Return 0 and let observability show
     * that pricing is unavailable.
     */
    if (!pricing) {
      return 0;
    }

    const inputCost = (inputTokens / 1_000_000) * pricing.inputPerMillionTokens;

    const outputCost =
      (outputTokens / 1_000_000) * pricing.outputPerMillionTokens;

    return Number((inputCost + outputCost).toFixed(8));
  }
}
