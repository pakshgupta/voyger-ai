import { TripStayStatus } from 'src/models/stay/tripStay.enums';
import { z } from 'zod';

export const UpdateTripStaySchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(1000).optional(),
  arrivalDate: z.coerce.date().optional(),
  departureDate: z.coerce.date().optional(),
  planningNotes: z.string().optional(),
  sortOrder: z.number().int().positive().optional(),
  status: z.nativeEnum(TripStayStatus).optional(),
});

export type UpdateTripStayInput = z.infer<typeof UpdateTripStaySchema>;
