import { HydratedDocument, InferSchemaType, Schema } from 'mongoose';
import { applyBaseSchema } from '../../common/database';
import { ReflectionMood } from './reflection.enums';

const ReflectionSchema = new Schema(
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
      index: true,
    },

    tripDayId: {
      type: Schema.Types.ObjectId,
      ref: 'TripDay',
      default: null,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    summary: {
      type: String,
      required: true,
      trim: true,
    },

    mood: {
      type: String,
      enum: Object.values(ReflectionMood),
      default: ReflectionMood.UNKNOWN,
    },

    highlights: [
      {
        type: String,
        trim: true,
      },
    ],

    recommendations: [
      {
        type: String,
        trim: true,
      },
    ],

    observations: [
      {
        type: String,
        trim: true,
      },
    ],

    rating: {
      type: Number,
      default: null,
    },

    generatedBy: {
      type: String,
      required: true,
    },

    metadata: {
      type: Schema.Types.Mixed,
      default: null,
    },
  },
  {
    collection: 'reflections',
  },
);

applyBaseSchema(ReflectionSchema);

ReflectionSchema.index({
  userId: 1,
  tripId: 1,
});

ReflectionSchema.index({
  tripDayId: 1,
});

export type Reflection = InferSchemaType<typeof ReflectionSchema> & {
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
  deletedAt: Date | null;
};
export type ReflectionDocument = HydratedDocument<Reflection>;
export { ReflectionSchema };
