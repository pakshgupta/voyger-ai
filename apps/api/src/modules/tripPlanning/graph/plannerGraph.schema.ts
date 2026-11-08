import { PlannerPlanInputSchema } from 'src/modules/ai/agents/planner/planner.schema';
import { TripVisibility } from 'src/models/trip/trip.enums';
import { z } from 'zod';
import { DraftTripPlanSchema } from '../schema/draft-trip-plan.schema';

const OBJECT_ID = /^[a-f\d]{24}$/i;

export const StartPlanRunSchema = z.object({
  request: DraftTripPlanSchema,
  primaryPlaceId: z.string().regex(OBJECT_ID, 'Invalid place id').optional(),
  googlePlaceId: z.string().trim().min(1).optional(),
  currency: z
    .string()
    .trim()
    .length(3)
    .transform((value) => value.toUpperCase())
    .default('INR'),
  visibility: z.nativeEnum(TripVisibility).optional(),
});

export type StartPlanRunInput = z.infer<typeof StartPlanRunSchema>;

const OPTION_ID = z.string().trim().min(1).max(200);

/** Venues the traveler chose from the run's options, for a rebuild. */
export const PlanPicksSchema = z.object({
  hotelId: OPTION_ID.nullish(),
  restaurantIds: z.array(OPTION_ID).max(12).default([]),
  placeIds: z.array(OPTION_ID).max(12).default([]),
});

export type PlanPicks = z.infer<typeof PlanPicksSchema>;

/** What the human decides at the approval step. */
export const PlanDecisionSchema = z.union([
  z.object({
    approved: z.literal(true),
    /** Optional edits; re-validated before the run resumes. */
    plan: PlannerPlanInputSchema.optional(),
  }),
  z.object({
    approved: z.literal(false),
    /** With feedback the planner revises (bounded); without, the run ends. */
    feedback: z.string().trim().min(1).max(1000).optional(),
    /** Venues to rebuild the plan around; also triggers a revision. */
    picks: PlanPicksSchema.optional(),
  }),
]);

export type PlanDecision = z.infer<typeof PlanDecisionSchema>;

/** The traveler's answer when the budget can't cover the trip. */
export const BudgetAnswerSchema = z.object({
  /**
   * Go on with `travelId`, a way there that fits the budget; false ends the
   * run so they can change their details.
   */
  proceed: z.boolean(),
  travelId: OPTION_ID.optional(),
});

export type BudgetAnswer = z.infer<typeof BudgetAnswerSchema>;

/** Step 2: where to stay. A null hotel lets Voyager choose. */
export const StayAnswerSchema = z.object({
  /** False ends the run so the traveler can change their details. */
  proceed: z.boolean(),
  hotelId: OPTION_ID.nullish(),
});

export type StayAnswer = z.infer<typeof StayAnswerSchema>;

export const PlanRunIdSchema = z.string().uuid();
