import { StayLocationType } from 'src/models/stayLocation/stayLocation.enums';
import { z } from 'zod';

export const UpdateStayLocationSchema = z.object({
  name: z.string().trim().min(2).max(150).optional(),
  type: z.nativeEnum(StayLocationType).optional(),
  address: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  phoneNumber: z.string().optional(),
  website: z.string().url().optional(),
  checkInAt: z.coerce.date().optional(),
  checkOutAt: z.coerce.date().optional(),
  notes: z.string().max(1000).optional(),
});

export type UpdateStayLocationInput = z.infer<typeof UpdateStayLocationSchema>;
