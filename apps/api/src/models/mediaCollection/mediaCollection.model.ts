import { InferSchemaType, Model, Schema, model } from "mongoose";
import { applyBaseSchema } from "../../common/database";
import { MediaCollectionType } from "./mediaCollection.enums";

const MediaCollectionSchema = new Schema(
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

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    description: {
      type: String,
      default: null,
      trim: true,
      maxlength: 1000,
    },

    type: {
      type: String,
      enum: Object.values(MediaCollectionType),
      required: true,
      index: true,
    },

    coverMediaId: {
      type: Schema.Types.ObjectId,
      ref: "Media",
      default: null,
    },

    generatedByAI: {
      type: Boolean,
      default: false,
      index: true,
    },
    mediaCount: {
      type: Number,
      default: 0,
    },
  },
  {
    collection: "media_collections",
  },
);

applyBaseSchema(MediaCollectionSchema);

MediaCollectionSchema.index({
  userId: 1,
  type: 1,
});

MediaCollectionSchema.index({
  tripId: 1,
});

export type MediaCollectionDocument = InferSchemaType<
  typeof MediaCollectionSchema
>;

export const MediaCollectionModel: Model<MediaCollectionDocument> =
  model<MediaCollectionDocument>("MediaCollection", MediaCollectionSchema);
