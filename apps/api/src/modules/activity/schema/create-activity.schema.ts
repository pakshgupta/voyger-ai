import {
  ActivityCategory,
  ActivitySource,
  ActivityStatus,
  ActivityType,
} from 'src/models/activity/activity.enums';
import { z } from 'zod';

export const CreateActivitySchema = z.object({
  tripDayId: z.string(),
  googlePlaceId: z.string(),
  bookingId: z.string().optional(),
  title: z.string().trim().min(2).max(120),
  description: z.string().max(1000).optional(),
  category: z.nativeEnum(ActivityCategory),
  type: z.nativeEnum(ActivityType),
  source: z.nativeEnum(ActivitySource).optional(),
  status: z.nativeEnum(ActivityStatus).optional(),
  startTime: z.coerce.date(),
  endTime: z.coerce.date(),
  estimatedDuration: z.number().min(0),
  estimatedCost: z.object({
    amount: z.number().min(0),
    currency: z.string().default('USD'),
  }),
  isFlexible: z.boolean().optional(),
  sortOrder: z.number().int().positive(),
});

export type CreateActivityInput = z.infer<typeof CreateActivitySchema>;
