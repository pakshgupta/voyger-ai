import { HydratedDocument, InferSchemaType, Schema } from 'mongoose';
import { applyBaseSchema } from '../../common/database';
import {
  ReminderStatus,
  ReminderTargetType,
  ReminderType,
} from './reminder.enums';

const ReminderSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    tripId: {
      type: Schema.Types.ObjectId,
      ref: 'Trip',
      default: null,
      index: true,
    },

    jobId: {
      type: String,
      default: null,
      index: true,
    },

    type: {
      type: String,
      enum: Object.values(ReminderType),
      required: true,
      index: true,
    },

    targetType: {
      type: String,
      enum: Object.values(ReminderTargetType),
      default: null,
      index: true,
    },

    targetId: {
      type: Schema.Types.ObjectId,
      default: null,
      index: true,
    },

    event: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    description: {
      type: String,
      default: null,
      trim: true,
      maxlength: 2000,
    },

    triggerAt: {
      type: Date,
      required: true,
      index: true,
    },

    status: {
      type: String,
      enum: Object.values(ReminderStatus),
      default: ReminderStatus.SCHEDULED,
      required: true,
      index: true,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    /** While `sending`: when the claim expires and another sender may retry. */
    leaseUntil: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'reminders',
  },
);

applyBaseSchema(ReminderSchema);

ReminderSchema.index({
  userId: 1,
  status: 1,
});

ReminderSchema.index({
  userId: 1,
  triggerAt: 1,
});

ReminderSchema.index({
  targetType: 1,
  targetId: 1,
});

ReminderSchema.index({
  tripId: 1,
});

export type Reminder = InferSchemaType<typeof ReminderSchema>;
export type ReminderDocument = HydratedDocument<Reminder>;
export { ReminderSchema };
