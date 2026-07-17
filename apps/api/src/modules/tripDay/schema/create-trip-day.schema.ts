import { TripDayStatus } from 'src/models/day/tripDay.enums';
import { z } from 'zod';

export const CreateTripDaySchema = z.object({
  stayId: z.string(),
  date: z.coerce.date(),
  dayNumber: z.number().int().positive(),
  title: z.string().max(120).optional(),
  summary: z.string().max(1000).optional(),
  sortOrder: z.number().int().positive(),
  isFlexible: z.boolean().optional(),
  status: z.nativeEnum(TripDayStatus).optional(),
});

export type CreateTripDayInput = z.infer<typeof CreateTripDaySchema>;
