import { TripStatus, TripVisibility } from 'src/models/trip/trip.enums';
import { z } from 'zod';

export const UpdateTripSchema = z.object({
  title: z.string().trim().min(3).max(120).optional(),
  description: z.string().trim().max(1000).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  visibility: z.nativeEnum(TripVisibility).optional(),
  status: z.nativeEnum(TripStatus).optional(),
});

export type UpdateTripInput = z.infer<typeof UpdateTripSchema>;
