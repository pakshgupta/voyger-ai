import { HydratedDocument, InferSchemaType, Schema } from 'mongoose';
import { applyBaseSchema } from '../../common/database';
import {
  NotificationCategory,
  NotificationPriority,
  NotificationStatus,
} from './notification.enums';
import { NotificationActionSchema } from './notification.schema';

const NotificationSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    reminderId: {
      type: Schema.Types.ObjectId,
      ref: 'Reminder',
      default: null,
      index: true,
    },

    tripId: {
      type: Schema.Types.ObjectId,
      ref: 'Trip',
      default: null,
      index: true,
    },

    category: {
      type: String,
      enum: Object.values(NotificationCategory),
      required: true,
      index: true,
    },

    priority: {
      type: String,
      enum: Object.values(NotificationPriority),
      required: true,
      default: NotificationPriority.MEDIUM,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },

    action: {
      type: NotificationActionSchema,
      default: null,
    },

    NotificationReadStatus: {
      type: String,
      enum: Object.values(NotificationStatus),
      required: true,
      default: NotificationStatus.UNREAD,
      index: true,
    },

    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'notifications',
  },
);

applyBaseSchema(NotificationSchema);

NotificationSchema.index({
  userId: 1,
  status: 1,
});

NotificationSchema.index({
  userId: 1,
  createdAt: -1,
});

NotificationSchema.index({
  tripId: 1,
});

NotificationSchema.index({
  reminderId: 1,
});

export type Notification = InferSchemaType<typeof NotificationSchema>;
export type NotificationDocument = HydratedDocument<Notification>;
export { NotificationSchema };
