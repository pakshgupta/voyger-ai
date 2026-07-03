import { Types } from "mongoose";
import { BaseEntity } from "../../common/database";
import {
  NotificationCategory,
  NotificationChannel,
} from "./notificationPreference.enums";

export interface DeliveryChannelPreference {
  channel: NotificationChannel;
  enabled: boolean;
}

export interface QuietHours {
  enabled: boolean;
  start: string;
  end: string;
}

export interface NotificationPreference extends BaseEntity {
  userId: Types.ObjectId;
  deliveryChannels: DeliveryChannelPreference[];
  subscribedCategories: NotificationCategory[];
  quietHours: QuietHours;
  timezone: string;
}
