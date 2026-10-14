/** Shape of `GET /discover`. */

export interface DestinationIdea {
  id: string;
  name: string;
  country: string;
  headline: string;
  /** Why this place, tied to the traveler's real signals when there are any. */
  why: string;
  bestMonths: string;
  idealDays: number;
  tags: string[];
  /** Rough spend per person per day, in the result's currency. */
  dailyBudget: number | null;
  photoUrl?: string;
}

export interface DiscoverResult {
  /** False when Voyager knows nothing about the traveler yet. */
  personalized: boolean;
  basis: {
    trips: number;
    memories: number;
    reflections: number;
    hasTravelDna: boolean;
  };
  currency: string;
  generatedAt: string;
  destinations: DestinationIdea[];
}
