import { HydratedDocument, InferSchemaType, Schema } from 'mongoose';

import { applyBaseSchema } from '../../common/database';
import { MoneySchema } from '../../common/database/valueObject';

import {
  ActivityCategory,
  ActivitySource,
  ActivityStatus,
  ActivityType,
  TimeOfDay,
} from './activity.enums';

const ActivitySchema = new Schema(
  {
    tripDayId: {
      type: Schema.Types.ObjectId,
      ref: 'TripDay',
      required: true,
      index: true,
    },

    googlePlaceId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },

    bookingId: {
      type: Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
    },

    /**
     * The id of the listed venue (in the trip's saved plan options) this
     * activity is at, checked in code when it was planned; null when it is
     * not a verified venue.
     */
    venueId: {
      type: String,
      default: null,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    description: {
      type: String,
      default: null,
      trim: true,
      maxlength: 1000,
    },

    category: {
      type: String,
      enum: Object.values(ActivityCategory),
      required: true,
      index: true,
    },

    type: {
      type: String,
      enum: Object.values(ActivityType),
      required: true,
      index: true,
    },

    source: {
      type: String,
      enum: Object.values(ActivitySource),
      default: ActivitySource.AI,
    },

    status: {
      type: String,
      enum: Object.values(ActivityStatus),
      default: ActivityStatus.PLANNED,
      index: true,
    },

    startTime: {
      type: Date,
      required: true,
    },

    endTime: {
      type: Date,
      required: true,
    },

    estimatedDuration: {
      type: Number,
      required: true,
      min: 0,
    },

    estimatedCost: {
      type: MoneySchema,
      required: true,
      default: {
        amount: 0,
        currency: 'USD',
      },
    },

    /** false = pinned: the traveler fixed `startTime`. */
    isFlexible: {
      type: Boolean,
      default: true,
    },

    /** Null on plans saved before this existed: derive it from startTime. */
    timeOfDay: {
      type: String,
      enum: [...Object.values(TimeOfDay), null],
      default: null,
    },

    isCompleted: {
      type: Boolean,
      default: false,
    },

    coverMediaId: {
      type: Schema.Types.ObjectId,
      ref: 'Media',
      default: null,
    },

    sortOrder: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  {
    collection: 'activities',
  },
);

applyBaseSchema(ActivitySchema);

ActivitySchema.index({
  tripDayId: 1,
  sortOrder: 1,
});

ActivitySchema.index({
  placeId: 1,
});

ActivitySchema.index({
  category: 1,
  type: 1,
});

export type Activity = InferSchemaType<typeof ActivitySchema>;
export type ActivityDocument = HydratedDocument<Activity>;
export { ActivitySchema };
