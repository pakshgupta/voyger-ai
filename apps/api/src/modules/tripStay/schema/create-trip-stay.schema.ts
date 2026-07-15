import { TripStayStatus } from 'src/models/stay/tripStay.enums';
import { z } from 'zod';

export const CreateTripStaySchema = z
  .object({
    tripId: z.string(),
    googlePlaceId: z.string().min(1),
    stayLocationId: z.string().optional(),
    title: z.string().trim().min(2).max(120),
    description: z.string().trim().max(1000).optional(),
    arrivalDate: z.coerce.date(),
    departureDate: z.coerce.date(),
    sortOrder: z.number().int().positive(),
    planningNotes: z.string().optional(),
    status: z.nativeEnum(TripStayStatus).optional(),
  })
  .refine((data) => data.departureDate >= data.arrivalDate, {
    path: ['departureDate'],
    message: 'Departure date must be after arrival date',
  });

export type CreateTripStayInput = z.infer<typeof CreateTripStaySchema>;
