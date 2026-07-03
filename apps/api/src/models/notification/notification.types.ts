import { Types } from "mongoose";
import { BaseEntity } from "../../common/database";

import {
  NotificationActionType,
  NotificationCategory,
  NotificationPriority,
  NotificationStatus,
} from "./notification.enums";

export interface NotificationAction {
  type: NotificationActionType;
  targetId?: Types.ObjectId | null;
  url?: string | null;
  label?: string | null;
}

export interface Notification extends BaseEntity {
  userId: Types.ObjectId;
  reminderId?: Types.ObjectId | null;
  tripId?: Types.ObjectId | null;
  category: NotificationCategory;
  priority: NotificationPriority;
  title: string;
  message: string;
  action?: NotificationAction | null;
  status: NotificationStatus;
  readAt?: Date | null;
}
