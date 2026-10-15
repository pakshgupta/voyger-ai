import { z } from 'zod';

import {
  ReminderTargetType,
  ReminderType,
} from '../../../models/reminder/reminder.enums';

/** The owner comes from the session, never the body. */
export const CreateReminderSchema = z.object({
  tripId: z.string().optional(),
  type: z.nativeEnum(ReminderType),
  targetType: z.nativeEnum(ReminderTargetType).optional(),
  targetId: z.string().optional(),
  event: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional(),
  triggerAt: z.coerce.date(),
});

export type CreateReminderInput = z.infer<typeof CreateReminderSchema>;
