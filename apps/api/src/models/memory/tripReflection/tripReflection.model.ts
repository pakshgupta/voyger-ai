import { InferSchemaType, Model, Schema, model } from 'mongoose';
import { applyBaseSchema } from '../../../common/database';
import {
  ReflectionItemSchema,
  TimelineEventSchema,
} from './tripReflection.schema';

const TripReflectionSchema = new Schema(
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
      required: true,
      unique: true,
    },

    story: {
      type: String,
      required: true,
      trim: true,
      maxlength: 10000,
    },

    timeline: {
      type: [TimelineEventSchema],
      default: [],
    },

    highlights: {
      type: [ReflectionItemSchema],
      default: [],
    },

    achievements: {
      type: [ReflectionItemSchema],
      default: [],
    },

    lessons: {
      type: [ReflectionItemSchema],
      default: [],
    },

    recommendations: {
      type: [ReflectionItemSchema],
      default: [],
    },

    budgetSummary: {
      type: String,
      default: null,
      trim: true,
      maxlength: 3000,
    },

    favoritePlaceIds: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Place',
      },
    ],

    version: {
      type: Number,
      default: 1,
      min: 1,
    },
  },
  {
    collection: 'trip_reflections',
  },
);

applyBaseSchema(TripReflectionSchema);

TripReflectionSchema.index({
  userId: 1,
});

TripReflectionSchema.index({
  tripId: 1,
});

export type TripReflectionDocument = InferSchemaType<
  typeof TripReflectionSchema
>;

export const TripReflectionModel: Model<TripReflectionDocument> =
  model<TripReflectionDocument>('TripReflection', TripReflectionSchema);
