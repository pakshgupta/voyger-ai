import { TripDayStatus } from 'src/models/day/tripDay.enums';
import { z } from 'zod';

export const UpdateTripDaySchema = z.object({
  title: z.string().max(120).optional(),
  summary: z.string().max(1000).optional(),
  status: z.nativeEnum(TripDayStatus).optional(),
  isFlexible: z.boolean().optional(),
  sortOrder: z.number().int().positive().optional(),
});

export type UpdateTripDayInput = z.infer<typeof UpdateTripDaySchema>;
