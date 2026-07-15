import { z } from 'zod';
import {
  TravelerRole,
  TravelerStatus,
} from '../../../models/traveler/traveler.enums';

export const UpdateTravelerSchema = z.object({
  preferredName: z.string().trim().min(2).max(80).optional(),
  email: z.string().email().optional(),
  phoneNumber: z.string().optional(),
  role: z.nativeEnum(TravelerRole).optional(),
  status: z.nativeEnum(TravelerStatus).optional(),
});

export type UpdateTravelerInput = z.infer<typeof UpdateTravelerSchema>;
