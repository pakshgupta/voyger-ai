import { z } from 'zod';

import {
  NotificationActionType,
  NotificationCategory,
  NotificationPriority,
} from '../../../models/notification/notification.enums';

const NotificationActionSchema = z.object({
  type: z
    .nativeEnum(NotificationActionType)
    .default(NotificationActionType.NONE),

  targetId: z.string().optional(),

  url: z.string().trim().url().optional(),

  label: z.string().trim().max(100).optional(),
});

export const CreateNotificationSchema = z.object({
  userId: z.string().min(1),

  reminderId: z.string().optional(),

  tripId: z.string().optional(),

  category: z.nativeEnum(NotificationCategory),

  priority: z
    .nativeEnum(NotificationPriority)
    .default(NotificationPriority.MEDIUM),

  title: z.string().trim().min(1).max(200),

  message: z.string().trim().min(1).max(3000),

  action: NotificationActionSchema.optional(),
});

export type CreateNotificationInput = z.infer<typeof CreateNotificationSchema>;
