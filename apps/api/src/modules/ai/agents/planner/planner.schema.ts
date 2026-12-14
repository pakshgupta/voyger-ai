import { z } from 'zod';

/*
 * OpenAI's structured-output mode requires every field to be present, so
 * "unknown" is `null`, never an omitted/optional key. (An `.optional()` here
 * makes OpenAI reject the whole request, and planning fails with a 503.)
 * tests/strict-schemas.spec.ts guards every AI-facing schema against this.
 */
export const ActivitySchema = z.object({
  time: z
    .string()
    .describe(
      'Local start time on a 24-hour clock as HH:mm, e.g. "09:30" or "19:00". Never words like "Morning".',
    ),
  title: z
    .string()
    .describe('A specific named place or experience, not a generic label.'),
  description: z
    .string()
    .describe('One or two sentences: what to do there and why it fits.'),
  estimatedCost: z
    .number()
    .nullable()
    .describe(
      'Estimated cost for the whole group in the traveler currency, or null if free or unknown.',
    ),
  venueId: z
    .string()
    .nullable()
    .describe(
      'The id in brackets of the listed restaurant or place this activity is at, e.g. "r3" or "p2". null when it is not one of the listed venues (travel, check-in, a walk, an unlisted landmark).',
    ),
});

export const ItineraryDaySchema = z.object({
  day: z.number().describe('Day number, starting at 1.'),
  title: z.string().describe('A short theme for the day.'),
  summary: z.string().describe('One sentence overview of the day.'),
  activities: z
    .array(ActivitySchema)
    .describe('The day in chronological order, 4 to 6 activities.'),
});

export const StaySchema = z.object({
  name: z
    .string()
    .describe('Exactly the hotel name as written in the hotels list.'),
  reason: z
    .string()
    .describe('One sentence: why this place suits this traveler and plan.'),
  estimatedNightly: z
    .number()
    .nullable()
    .describe(
      'Only when the list gives no price for this place: your realistic estimate of one night for the group, in the trip currency. Otherwise null.',
    ),
});

/** What the model must return. */
export const PlannerResponseSchema = z.object({
  tripTitle: z.string(),
  destination: z.string(),
  summary: z.string(),
  stay: StaySchema.nullable().describe(
    'The one hotel from the hotels list you recommend as the base, or null when no hotels are listed.',
  ),
  itinerary: z.array(ItineraryDaySchema),
  estimatedBudget: z
    .number()
    .nullable()
    .describe('Rough total for the trip in the traveler currency, or null.'),
  travelTips: z.array(z.string()).describe('3 to 5 practical tips.'),
  packingHighlights: z
    .array(z.string())
    .describe('4 to 8 items suited to the season and plans.'),
});

export type PlannerResponse = z.infer<typeof PlannerResponseSchema>;

/** Money fields may be omitted or null when a plan comes back from a client. */
const lenientAmount = () =>
  z
    .number()
    .nullish()
    .transform((value) => value ?? null);

/**
 * A plan arriving from a client (the traveler's edits, or the draft echoed
 * back). Same shape as the AI's output, but unknown amounts may be missing;
 * the result is normalised to exactly `PlannerResponse`.
 */
export const PlannerPlanInputSchema = PlannerResponseSchema.extend({
  estimatedBudget: lenientAmount(),
  stay: StaySchema.extend({ estimatedNightly: lenientAmount() })
    .nullish()
    .transform((value) => value ?? null),
  itinerary: z.array(
    ItineraryDaySchema.extend({
      activities: z.array(
        ActivitySchema.extend({
          estimatedCost: lenientAmount(),
          // Plans from before venue ids, or edited by hand, may not have one.
          // The server re-checks every id against the run's own options.
          venueId: z
            .string()
            .max(200)
            .nullish()
            .transform((value) => value ?? null),
        }),
      ),
    }),
  ),
});

export type PlannerPlanInput = z.infer<typeof PlannerPlanInputSchema>;
