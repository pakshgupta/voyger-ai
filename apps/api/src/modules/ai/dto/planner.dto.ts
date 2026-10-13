import { z } from 'zod';

export const PlannerSchema = z.object({
  destination: z.string().trim().min(1),
  startDate: z.string(),
  endDate: z.string(),
  budget: z.number().positive().optional(),
  /** Currency for the budget and for every estimated cost. */
  currency: z.string().trim().length(3).default('USD'),
  /** Where the traveler is flying from (city or airport), for flight options. */
  origin: z.string().trim().min(1).max(120).optional(),
  travelers: z.number().int().positive().default(1),
  interests: z.array(z.string()).default([]),
});

export type PlannerDto = z.infer<typeof PlannerSchema>;
