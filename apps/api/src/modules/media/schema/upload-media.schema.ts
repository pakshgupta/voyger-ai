import { z } from 'zod';

export const UploadMediaSchema = z.object({
  tripId: z.string().optional(),
  travelerId: z.string().optional(),
  googlePlaceId: z.string().optional(),
});

export type UploadMediaInput = z.infer<typeof UploadMediaSchema>;
