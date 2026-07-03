import { InferSchemaType, Model, Schema, model } from "mongoose";
import { applyBaseSchema } from "../../common/database";
import {
  NotificationCategory,
  NotificationChannel,
} from "./notificationPreference.enums";
import {
  DeliveryChannelPreferenceSchema,
  QuietHoursSchema,
} from "./notificationPreference.schema";

const NotificationPreferenceSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    deliveryChannels: {
      type: [DeliveryChannelPreferenceSchema],
      default: [
        {
          channel: NotificationChannel.IN_APP,
          enabled: true,
        },
        {
          channel: NotificationChannel.PUSH,
          enabled: true,
        },
        {
          channel: NotificationChannel.EMAIL,
          enabled: true,
        },
      ],
    },

    subscribedCategories: {
      type: [
        {
          type: String,
          enum: Object.values(NotificationCategory),
        },
      ],
      default: Object.values(NotificationCategory),
    },

    quietHours: {
      type: QuietHoursSchema,
      default: () => ({}),
    },

    timezone: {
      type: String,
      default: "UTC",
      trim: true,
    },
  },
  {
    collection: "notification_preferences",
  },
);

applyBaseSchema(NotificationPreferenceSchema);

NotificationPreferenceSchema.index({
  userId: 1,
});

export type NotificationPreferenceDocument = InferSchemaType<
  typeof NotificationPreferenceSchema
>;

export const NotificationPreferenceModel: Model<NotificationPreferenceDocument> =
  model<NotificationPreferenceDocument>(
    "NotificationPreference",
    NotificationPreferenceSchema,
  );
