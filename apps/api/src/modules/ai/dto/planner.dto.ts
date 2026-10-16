import { z } from 'zod';

export const PlannerSchema = z.object({
  destination: z.string().trim().min(1),
  /** The traveler's own name for the trip; replaces the AI's title. */
  tripName: z.string().trim().min(3).max(120).optional(),
  startDate: z.string(),
  endDate: z.string(),
  budget: z.number().positive().optional(),
  /** Currency for the budget and for every estimated cost. */
  currency: z.string().trim().length(3).default('USD'),
  /** Where the traveler starts (city, or an airport for flights). */
  origin: z.string().trim().min(1).max(120).optional(),
  /** How they get there; flights are only searched when they make sense. */
  travelMode: z
    .enum(['flight', 'train', 'bus', 'own_vehicle', 'unsure'])
    .default('unsure'),
  /** Where they'll sleep: a hotel, a budget stay, or nowhere to book. */
  stayType: z.enum(['hotel', 'budget', 'none']).default('hotel'),
  travelers: z.number().int().positive().default(1),
  interests: z.array(z.string()).default([]),
});

/**
 * A planner request. The travel mode and stay type have defaults when parsed,
 * but code (and runs started before they existed) may leave them out.
 */
export type PlannerDto = Omit<
  z.infer<typeof PlannerSchema>,
  'travelMode' | 'stayType'
> &
  Partial<Pick<z.infer<typeof PlannerSchema>, 'travelMode' | 'stayType'>>;
