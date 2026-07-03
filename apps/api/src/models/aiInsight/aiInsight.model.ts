import { InferSchemaType, Model, Schema, model } from "mongoose";
import { applyBaseSchema } from "../../common/database";
import { AIInsightType } from "./aiInsight.enums";

const AIInsightSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    tripId: {
      type: Schema.Types.ObjectId,
      ref: "Trip",
      default: null,
      index: true,
    },

    type: {
      type: String,
      enum: Object.values(AIInsightType),
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    confidence: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
    },
  },
  {
    collection: "ai_insights",
  },
);

applyBaseSchema(AIInsightSchema);

export type AIInsightDocument = InferSchemaType<typeof AIInsightSchema>;

export const AIInsightModel: Model<AIInsightDocument> = model(
  "AIInsight",
  AIInsightSchema,
);
