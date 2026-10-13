import { z } from 'zod';
import { PlannerSchema } from 'src/modules/ai/dto/planner.dto';

/**
 * Longest trip Voyager plans in one go. A plan is a single model response
 * (about 70 tokens per activity), so longer trips would be cut off.
 */
export const MAX_TRIP_DAYS = 14;

const DAY_MS = 24 * 60 * 60 * 1000;

export const DraftTripPlanSchema = PlannerSchema.superRefine((data, ctx) => {
  const start = new Date(data.startDate);
  const end = new Date(data.endDate);

  if (Number.isNaN(start.getTime())) {
    ctx.addIssue({
      code: 'custom',
      path: ['startDate'],
      message: 'Invalid start date',
    });
    return;
  }

  if (Number.isNaN(end.getTime())) {
    ctx.addIssue({
      code: 'custom',
      path: ['endDate'],
      message: 'Invalid end date',
    });
    return;
  }

  if (end < start) {
    ctx.addIssue({
      code: 'custom',
      path: ['endDate'],
      message: 'End date must be after start date',
    });
    return;
  }

  if (
    Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1 >
    MAX_TRIP_DAYS
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['endDate'],
      message: `Trips longer than ${MAX_TRIP_DAYS} days cannot be planned`,
    });
  }
});

export type DraftTripPlanInput = z.infer<typeof DraftTripPlanSchema>;
