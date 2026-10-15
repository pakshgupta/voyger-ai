import { z } from 'zod';

import {
  ReminderTargetType,
  ReminderType,
} from '../../../models/reminder/reminder.enums';

/** Status changes go through complete/cancel, so a sent reminder can't be re-armed. */
export const UpdateReminderSchema = z.object({
  type: z.nativeEnum(ReminderType).optional(),
  targetType: z.nativeEnum(ReminderTargetType).nullable().optional(),
  targetId: z.string().nullable().optional(),
  event: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  triggerAt: z.coerce.date().optional(),
});

export type UpdateReminderInput = z.infer<typeof UpdateReminderSchema>;
