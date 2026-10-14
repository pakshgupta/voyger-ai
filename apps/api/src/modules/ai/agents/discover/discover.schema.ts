import { z } from 'zod';

export const DISCOVER_COUNT = 6;

/*
 * AI-facing: every field present, unknown is null (OpenAI strict mode; see
 * strict-schemas.spec.ts).
 */
export const DestinationIdeaSchema = z.object({
  name: z
    .string()
    .describe('The place, e.g. "Kanazawa" or "The Amalfi Coast".'),
  country: z.string(),
  headline: z
    .string()
    .describe('A short, specific hook of at most 12 words. No hype words.'),
  why: z
    .string()
    .describe(
      "One or two sentences. When personal signals exist, name the specific memory, trip or Travel DNA trait it builds on. Otherwise explain why the timing or place suits most travellers. Never invent the traveler's past.",
    ),
  bestMonths: z.string().describe('When to go, e.g. "Apr-May, Oct-Nov".'),
  idealDays: z.number().describe('A sensible trip length in days, 2 to 14.'),
  tags: z
    .array(z.string())
    .describe('2 or 3 short themes, e.g. "Gardens", "Seafood", "Hiking".'),
  dailyBudget: z
    .number()
    .nullable()
    .describe(
      'Rough spend per person per day (stay, food, sights) in the requested currency, or null if unsure.',
    ),
});

export const DiscoverOutputSchema = z.object({
  destinations: z.array(DestinationIdeaSchema),
});

export type DestinationIdea = z.infer<typeof DestinationIdeaSchema>;

export const DiscoverQuerySchema = z.object({
  currency: z
    .string()
    .trim()
    .length(3)
    .transform((value) => value.toUpperCase())
    .default('USD'),
});

/** What the ideas were based on, shown to the traveler as-is. */
export interface DiscoverBasis {
  trips: number;
  memories: number;
  reflections: number;
  hasTravelDna: boolean;
}

export interface DiscoverResult {
  /** False for a traveler Voyager knows nothing about yet. */
  personalized: boolean;
  basis: DiscoverBasis;
  currency: string;
  generatedAt: string;
  destinations: (DestinationIdea & { photoUrl?: string; id: string })[];
}
