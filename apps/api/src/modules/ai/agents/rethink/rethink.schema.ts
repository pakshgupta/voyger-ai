import { z } from 'zod';

/*
 * AI-facing: every field present, unknown is null (OpenAI strict mode; see
 * strict-schemas.spec.ts).
 */
export const RethinkOutputSchema = z.object({
  summary: z
    .string()
    .describe(
      'One or two warm, plain sentences to the traveler on what changes and why. No hype.',
    ),
  changes: z.array(
    z.object({
      id: z.string().describe('The id of a remaining plan, exactly as given.'),
      action: z
        .enum(['keep', 'skip', 'shorten'])
        .describe('Leave it, drop it for today, or give it less time.'),
      duration: z
        .number()
        .nullable()
        .describe('New length in minutes when shortening, otherwise null.'),
      why: z.string().describe('A short reason, at most 12 words.'),
    }),
  ),
  additions: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
        timeOfDay: z.enum(['morning', 'afternoon', 'evening', 'night']),
        duration: z.number().describe('Minutes.'),
        why: z.string().describe('A short reason, at most 12 words.'),
      }),
    )
    .describe(
      'At most 2 new plans, preferably from the listed ideas. Empty if none are needed.',
    ),
});

export type RethinkOutput = z.infer<typeof RethinkOutputSchema>;
