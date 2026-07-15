import { ActivityStatus } from 'src/models/activity/activity.enums';
import { z } from 'zod';

export const UpdateActivitySchema = z.object({
  title: z.string().min(2).max(120).optional(),
  description: z.string().max(1000).optional(),
  status: z.nativeEnum(ActivityStatus).optional(),
  startTime: z.coerce.date().optional(),
  endTime: z.coerce.date().optional(),
  estimatedDuration: z.number().min(0).optional(),
  isFlexible: z.boolean().optional(),
  isCompleted: z.boolean().optional(),
  sortOrder: z.number().int().positive().optional(),
});

export type UpdateActivityInput = z.infer<typeof UpdateActivitySchema>;
