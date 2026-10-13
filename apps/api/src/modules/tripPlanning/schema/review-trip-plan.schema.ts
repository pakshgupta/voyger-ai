import { PlannerPlanInputSchema } from 'src/modules/ai/agents/planner/planner.schema';
import { TripVisibility } from 'src/models/trip/trip.enums';
import { z } from 'zod';
import { MAX_TRIP_DAYS } from './draft-trip-plan.schema';

const OBJECT_ID = /^[a-f\d]{24}$/i;

export const ReviewTripPlanSchema = z
  .object({
    // Optional: there is no Place lookup yet, so the planner works from the
    // destination text alone. See TripPlanFactory for the fallbacks.
    primaryPlaceId: z.string().regex(OBJECT_ID, 'Invalid place id').optional(),
    googlePlaceId: z.string().trim().min(1).optional(),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    travelers: z.number().int().positive().default(1),
    currency: z
      .string()
      .trim()
      .length(3)
      .transform((value) => value.toUpperCase())
      .default('USD'),
    visibility: z.nativeEnum(TripVisibility).optional(),
    // The (optionally user-edited) plan returned by the draft endpoint.
    plan: PlannerPlanInputSchema,
    // false keeps the saved trip as a draft; true marks it confirmed.
    confirm: z.boolean().default(false),
  })
  .refine((data) => data.endDate >= data.startDate, {
    path: ['endDate'],
    message: 'End date must be after start date',
  })
  .refine(
    (data) =>
      Math.round(
        (data.endDate.getTime() - data.startDate.getTime()) / 86_400_000,
      ) +
        1 <=
      MAX_TRIP_DAYS,
    { path: ['endDate'], message: 'Trip is too long to plan' },
  )
  .refine((data) => data.plan.itinerary.length > 0, {
    path: ['plan', 'itinerary'],
    message: 'Plan must contain at least one day',
  });

export type ReviewTripPlanInput = z.infer<typeof ReviewTripPlanSchema>;
