import { InferSchemaType, Model, Schema, model } from "mongoose";
import { applyBaseSchema } from "../../../common/database";
import { InsightCategory } from "./memoryInsight.enums";

const MemoryInsightSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    category: {
      type: String,
      enum: Object.values(InsightCategory),
      required: true,
      index: true,
    },

    observation: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },

    supportingMemoryIds: [
      {
        type: Schema.Types.ObjectId,
        ref: "Memory",
      },
    ],

    derivedFromTrips: [
      {
        type: Schema.Types.ObjectId,
        ref: "Trip",
      },
    ],

    confidence: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
    },

    lastVerifiedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },

    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    collection: "memory_insights",
  },
);

applyBaseSchema(MemoryInsightSchema);

MemoryInsightSchema.index({
  userId: 1,
  category: 1,
});

MemoryInsightSchema.index({
  userId: 1,
  confidence: -1,
});

MemoryInsightSchema.index({
  userId: 1,
  isArchived: 1,
});

MemoryInsightSchema.index({
  userId: 1,
  lastVerifiedAt: -1,
});

export type MemoryInsightDocument = InferSchemaType<typeof MemoryInsightSchema>;

export const MemoryInsightModel: Model<MemoryInsightDocument> =
  model<MemoryInsightDocument>("MemoryInsight", MemoryInsightSchema);
