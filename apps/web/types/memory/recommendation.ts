import { CurrencyCode, UUID } from "@/types";

import { Destination } from "../journey/destination";

export interface Recommendation {
  id: UUID;

  destination: Destination;

  coverImage: string;

  matchScore: number;

  title: string;

  reason: string;

  bestSeason: string;

  estimatedBudget: {
    currency: CurrencyCode;

    amount: number;
  };

  suggestedDays: number;
}
