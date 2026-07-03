import { Schema } from "mongoose";
import { NotificationChannel } from "./notificationPreference.enums";

export const DeliveryChannelPreferenceSchema = new Schema(
  {
    channel: {
      type: String,
      enum: Object.values(NotificationChannel),
      required: true,
    },

    enabled: {
      type: Boolean,
      default: true,
    },
  },
  {
    _id: false,
  },
);

export const QuietHoursSchema = new Schema(
  {
    enabled: {
      type: Boolean,
      default: false,
    },

    start: {
      type: String,
      default: "22:00",
    },

    end: {
      type: String,
      default: "08:00",
    },
  },
  {
    _id: false,
  },
);
