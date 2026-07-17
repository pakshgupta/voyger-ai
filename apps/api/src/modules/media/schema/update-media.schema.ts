import { MediaStatus } from 'src/models/media/media.enums';
import { z } from 'zod';

export const UpdateMediaSchema = z.object({
  status: z.nativeEnum(MediaStatus).optional(),
  processingVersion: z.number().positive().optional(),
});

export type UpdateMediaInput = z.infer<typeof UpdateMediaSchema>;
