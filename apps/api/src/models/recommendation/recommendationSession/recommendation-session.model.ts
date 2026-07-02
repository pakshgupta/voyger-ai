import { InferSchemaType, Model, Schema, model } from "mongoose";
import { applyBaseSchema } from "../../../common/database";
import { RecommendationSessionStatus } from "./recommendation-session.enums";

const RecommendationSessionSchema = new Schema(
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

    prompt: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },

    status: {
      type: String,
      enum: Object.values(RecommendationSessionStatus),
      required: true,
      default: RecommendationSessionStatus.CREATED,
    },

    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: "recommendation_sessions",
  },
);

applyBaseSchema(RecommendationSessionSchema);

export type RecommendationSessionDocument = InferSchemaType<
  typeof RecommendationSessionSchema
>;

export const RecommendationSessionModel: Model<RecommendationSessionDocument> =
  model("RecommendationSession", RecommendationSessionSchema);
