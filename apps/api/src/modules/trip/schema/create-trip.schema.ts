import { TripVisibility } from 'src/models/trip/trip.enums';
import { z } from 'zod';

export const CreateTripSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    description: z.string().trim().max(1000).optional(),
    primaryPlaceId: z.string(),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    visibility: z.nativeEnum(TripVisibility).optional(),
  })
  .refine((data) => data.endDate >= data.startDate, {
    path: ['endDate'],
    message: 'End date must be after start date',
  });

export type CreateTripInput = z.infer<typeof CreateTripSchema>;
