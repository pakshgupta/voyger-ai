import { Schema } from 'mongoose';
import { NotificationActionType } from './notification.enums';

export const NotificationActionSchema = new Schema(
  {
    type: {
      type: String,
      enum: Object.values(NotificationActionType),
      default: NotificationActionType.NONE,
    },

    targetId: {
      type: Schema.Types.ObjectId,
      default: null,
    },

    url: {
      type: String,
      default: null,
      trim: true,
    },

    label: {
      type: String,
      default: null,
      trim: true,
      maxlength: 100,
    },
  },
  {
    _id: false,
  },
);
