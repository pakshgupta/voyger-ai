import { z } from 'zod';
import {
  TravelerRole,
  TravelerStatus,
} from '../../../models/traveler/traveler.enums';

export const CreateTravelerSchema = z.object({
  tripId: z.string(),
  userId: z.string().optional(),
  preferredName: z.string().trim().min(2).max(80),
  email: z.string().email().optional(),
  phoneNumber: z.string().optional(),
  role: z.nativeEnum(TravelerRole).optional(),
  status: z.nativeEnum(TravelerStatus).optional(),
});

export type CreateTravelerInput = z.infer<typeof CreateTravelerSchema>;
