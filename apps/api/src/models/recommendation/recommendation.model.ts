import { InferSchemaType, Model, Schema, model } from "mongoose";
import { applyBaseSchema } from "../../common/database";
import { MoneySchema } from "../../common/database/valueObject";

import {
  RecommendationProvider,
  RecommendationType,
} from "./recommendation.enums";

const RecommendationSchema = new Schema(
  {
    sessionId: {
      type: Schema.Types.ObjectId,
      ref: "RecommendationSession",
      required: true,
      index: true,
    },

    tripId: {
      type: Schema.Types.ObjectId,
      ref: "Trip",
      default: null,
      index: true,
    },

    placeId: {
      type: Schema.Types.ObjectId,
      ref: "Place",
      default: null,
      index: true,
    },

    type: {
      type: String,
      enum: Object.values(RecommendationType),
      required: true,
      index: true,
    },

    provider: {
      type: String,
      enum: Object.values(RecommendationProvider),
      required: true,
      index: true,
    },

    providerResourceId: {
      type: String,
      default: null,
      trim: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    description: {
      type: String,
      default: null,
      trim: true,
      maxlength: 3000,
    },

    estimatedPrice: {
      type: MoneySchema,
      default: null,
    },

    score: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
    },

    recommendationRank: {
      type: Number,
      required: true,
      min: 1,
    },

    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
  },
  {
    collection: "recommendations",
  },
);

applyBaseSchema(RecommendationSchema);

RecommendationSchema.index({
  sessionId: 1,
  recommendationRank: 1,
});

RecommendationSchema.index({
  sessionId: 1,
  type: 1,
});

RecommendationSchema.index({
  provider: 1,
  providerResourceId: 1,
});

RecommendationSchema.index({
  score: -1,
});

export type RecommendationDocument = InferSchemaType<
  typeof RecommendationSchema
>;

export const RecommendationModel: Model<RecommendationDocument> =
  model<RecommendationDocument>("Recommendation", RecommendationSchema);
