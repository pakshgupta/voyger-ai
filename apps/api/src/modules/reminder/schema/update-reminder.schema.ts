import { z } from 'zod';

import {
  ReminderStatus,
  ReminderTargetType,
  ReminderType,
} from '../../../models/reminder/reminder.enums';

export const UpdateReminderSchema = z.object({
  type: z.nativeEnum(ReminderType).optional(),
  targetType: z.nativeEnum(ReminderTargetType).nullable().optional(),
  targetId: z.string().nullable().optional(),
  event: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  triggerAt: z.coerce.date().optional(),
  status: z.nativeEnum(ReminderStatus).optional(),
  completedAt: z.coerce.date().nullable().optional(),
});

export type UpdateReminderInput = z.infer<typeof UpdateReminderSchema>;
