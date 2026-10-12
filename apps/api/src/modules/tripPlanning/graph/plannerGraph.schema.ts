import { PlannerResponseSchema } from 'src/modules/ai/agents/planner/planner.schema';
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
    .default('USD'),
  visibility: z.nativeEnum(TripVisibility).optional(),
});

export type StartPlanRunInput = z.infer<typeof StartPlanRunSchema>;

/** What the human decides at the approval step. */
export const PlanDecisionSchema = z.union([
  z.object({
    approved: z.literal(true),
    /** Optional edits; re-validated before the run resumes. */
    plan: PlannerResponseSchema.optional(),
  }),
  z.object({
    approved: z.literal(false),
    /** With feedback the planner revises (bounded); without, the run ends. */
    feedback: z.string().trim().min(1).max(1000).optional(),
  }),
]);

export type PlanDecision = z.infer<typeof PlanDecisionSchema>;

export const PlanRunIdSchema = z.string().uuid();
