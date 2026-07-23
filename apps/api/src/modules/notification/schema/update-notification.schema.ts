import { z } from 'zod';

import {
  NotificationActionType,
  NotificationCategory,
  NotificationPriority,
  NotificationStatus,
} from '../../../models/notification/notification.enums';

const NotificationActionSchema = z.object({
  type: z.nativeEnum(NotificationActionType),

  targetId: z.string().nullable().optional(),

  url: z.string().trim().url().nullable().optional(),

  label: z.string().trim().max(100).nullable().optional(),
});

export const UpdateNotificationSchema = z.object({
  category: z.nativeEnum(NotificationCategory).optional(),

  priority: z.nativeEnum(NotificationPriority).optional(),

  title: z.string().trim().min(1).max(200).optional(),

  message: z.string().trim().min(1).max(3000).optional(),

  action: NotificationActionSchema.nullable().optional(),

  status: z.nativeEnum(NotificationStatus).optional(),

  readAt: z.coerce.date().nullable().optional(),
});

export type UpdateNotificationInput = z.infer<typeof UpdateNotificationSchema>;
