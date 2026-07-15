import { StayLocationType } from 'src/models/stayLocation/stayLocation.enums';
import { z } from 'zod';

export const CreateStayLocationSchema = z.object({
  tripStayId: z.string(),
  name: z.string().trim().min(2).max(150),
  type: z.nativeEnum(StayLocationType),
  address: z.string().trim().min(5),
  latitude: z.number(),
  longitude: z.number(),
  phoneNumber: z.string().optional(),
  website: z.string().url().optional(),
  checkInAt: z.coerce.date().optional(),
  checkOutAt: z.coerce.date().optional(),
  notes: z.string().max(1000).optional(),
});

export type CreateStayLocationInput = z.infer<typeof CreateStayLocationSchema>;
