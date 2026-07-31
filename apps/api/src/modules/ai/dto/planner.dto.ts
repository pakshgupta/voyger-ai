import { z } from 'zod';

export const PlannerSchema = z.object({
  destination: z.string().trim().min(1),
  startDate: z.string(),
  endDate: z.string(),
  budget: z.number().positive().optional(),
  travelers: z.number().int().positive().default(1),
  interests: z.array(z.string()).default([]),
});

export type PlannerDto = z.infer<typeof PlannerSchema>;
