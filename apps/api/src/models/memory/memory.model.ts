import { HydratedDocument, InferSchemaType, Schema } from 'mongoose';

import { applyBaseSchema } from '../../common/database';

import { MemoryImportance, MemorySource, MemoryType } from './memory.enums';

const MemorySchema = new Schema(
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

    googlePlaceId: {
      type: String,
      default: null,
      index: true,
    },

    /** The plan (place) on the trip this memory is about. */
    activityId: {
      type: Schema.Types.ObjectId,
      ref: 'Activity',
      default: null,
      index: true,
    },
    mediaId: {
      type: Schema.Types.ObjectId,
      ref: 'Media',
      default: null,
      index: true,
    },

    type: {
      type: String,
      enum: Object.values(MemoryType),
      required: true,
      index: true,
    },

    source: {
      type: String,
      enum: Object.values(MemorySource),
      required: true,
      index: true,
    },

    observation: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },

    tags: {
      type: [String],
      default: [],
      index: true,
    },

    importance: {
      type: String,
      enum: Object.values(MemoryImportance),
      default: MemoryImportance.MEDIUM,
      required: true,
      index: true,
    },

    confidence: {
      type: Number,
      default: null,
      min: 0,
      max: 1,
    },

    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    collection: 'memories',
  },
);

applyBaseSchema(MemorySchema);

MemorySchema.index({
  userId: 1,
  type: 1,
});

MemorySchema.index({
  userId: 1,
  importance: -1,
});

MemorySchema.index({
  userId: 1,
  isArchived: 1,
});

MemorySchema.index({
  userId: 1,
  tags: 1,
});

MemorySchema.index({
  tripId: 1,
});

MemorySchema.index({
  googlePlaceId: 1,
});

export type Memory = InferSchemaType<typeof MemorySchema> & {
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
  deletedAt: Date | null;
};

export type MemoryDocument = HydratedDocument<Memory>;

export { MemorySchema };
