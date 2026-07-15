import { InferSchemaType, Model, Schema, model } from 'mongoose';
import { applyBaseSchema } from '../../common/database';
import { TripDayStatus } from './tripDay.enums';

const TripDaySchema = new Schema(
  {
    stayId: {
      type: Schema.Types.ObjectId,
      ref: 'TripStay',
      required: true,
      index: true,
    },

    date: {
      type: Date,
      required: true,
    },

    dayNumber: {
      type: Number,
      required: true,
      min: 1,
    },

    title: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120,
    },

    summary: {
      type: String,
      default: null,
      trim: true,
      maxlength: 1000,
    },

    status: {
      type: String,
      enum: Object.values(TripDayStatus),
      default: TripDayStatus.PLANNED,
      index: true,
    },

    totalActivities: {
      type: Number,
      default: 0,
      min: 0,
    },

    estimatedWalkingDistance: {
      type: Number,
      default: 0,
      min: 0,
    },

    estimatedTravelTime: {
      type: Number,
      default: 0,
      min: 0,
    },

    sortOrder: {
      type: Number,
      required: true,
      min: 1,
    },
    isFlexible: {
      type: Boolean,
      default: false,
    },
  },
  {
    collection: 'trip_days',
  },
);

applyBaseSchema(TripDaySchema);

TripDaySchema.index({
  stayId: 1,
  sortOrder: 1,
});

TripDaySchema.index({
  stayId: 1,
  date: 1,
});

export type TripDayDocument = InferSchemaType<typeof TripDaySchema>;

export const TripDayModel: Model<TripDayDocument> = model<TripDayDocument>(
  'TripDay',
  TripDaySchema,
);
