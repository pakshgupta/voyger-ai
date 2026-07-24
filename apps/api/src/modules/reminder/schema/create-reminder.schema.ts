import { z } from 'zod';

import {
  ReminderStatus,
  ReminderTargetType,
  ReminderType,
} from '../../../models/reminder/reminder.enums';

export const CreateReminderSchema = z.object({
  userId: z.string().min(1),
  tripId: z.string().optional(),
  type: z.nativeEnum(ReminderType),
  targetType: z.nativeEnum(ReminderTargetType).optional(),
  targetId: z.string().optional(),
  event: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional(),
  triggerAt: z.coerce.date(),
  status: z.nativeEnum(ReminderStatus).default(ReminderStatus.SCHEDULED),
});

export type CreateReminderInput = z.infer<typeof CreateReminderSchema>;
