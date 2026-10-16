import { HydratedDocument, InferSchemaType, Schema } from 'mongoose';
import { applyBaseSchema } from '../../common/database';
import { TripStatus, TripVisibility } from './trip.enums';

const TripSchema = new Schema(
  {
    ownerUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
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
      maxlength: 1000,
      trim: true,
    },

    /** Where the trip goes, as the traveler typed it ("Mussoorie, India"). */
    destination: {
      type: String,
      default: null,
      maxlength: 120,
      trim: true,
    },

    coverMediaId: {
      type: Schema.Types.ObjectId,
      ref: 'Media',
      default: null,
    },

    primaryPlaceId: {
      type: Schema.Types.ObjectId,
      ref: 'Place',
      required: true,
    },

    startDate: {
      type: Date,
      required: true,
    },

    endDate: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: Object.values(TripStatus),
      default: TripStatus.DRAFT,
      index: true,
    },

    visibility: {
      type: String,
      enum: Object.values(TripVisibility),
      default: TripVisibility.PRIVATE,
    },

    budgetId: {
      type: Schema.Types.ObjectId,
      ref: 'Budget',
      default: null,
    },

    totalTravelers: {
      type: Number,
      default: 1,
      min: 1,
    },

    totalStays: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalDays: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalActivities: {
      type: Number,
      default: 0,
      min: 0,
    },
    planningVersion: {
      type: Number,
      default: 1,
    },
  },
  {
    collection: 'trips',
  },
);

applyBaseSchema(TripSchema);

TripSchema.index({
  ownerUserId: 1,
  status: 1,
});

TripSchema.index({
  startDate: 1,
  endDate: 1,
});

export type Trip = InferSchemaType<typeof TripSchema>;
export type TripDocument = HydratedDocument<Trip>;

export { TripSchema };
