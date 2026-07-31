import { z } from 'zod';

export const ActivitySchema = z.object({
  time: z.string(),
  title: z.string(),
  description: z.string(),
  estimatedCost: z.number().optional(),
});

export const ItineraryDaySchema = z.object({
  day: z.number(),
  title: z.string(),
  summary: z.string(),
  activities: z.array(ActivitySchema),
});

export const PlannerResponseSchema = z.object({
  tripTitle: z.string(),
  destination: z.string(),
  summary: z.string(),
  itinerary: z.array(ItineraryDaySchema),
  estimatedBudget: z.number().optional(),
  travelTips: z.array(z.string()),
  packingHighlights: z.array(z.string()),
});

export type PlannerResponse = z.infer<typeof PlannerResponseSchema>;
