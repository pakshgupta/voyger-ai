import { InferSchemaType, Model, Schema, model } from "mongoose";
import { applyBaseSchema } from "../../common/database";
import { MediaStatus, MediaType, StorageProvider } from "./media.enums";

const MediaSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    uploadedByTravelerId: {
      type: Schema.Types.ObjectId,
      ref: "Traveler",
      default: null,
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

    mediaCollectionId: {
      type: Schema.Types.ObjectId,
      ref: "MediaCollection",
      default: null,
      index: true,
    },

    type: {
      type: String,
      enum: Object.values(MediaType),
      required: true,
      index: true,
    },

    mimeType: {
      type: String,
      required: true,
      trim: true,
    },

    status: {
      type: String,
      enum: Object.values(MediaStatus),
      required: true,
      default: MediaStatus.UPLOADING,
      index: true,
    },

    storageProvider: {
      type: String,
      enum: Object.values(StorageProvider),
      required: true,
      default: StorageProvider.CLOUDINARY,
    },

    storageKey: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },

    secureUrl: {
      type: String,
      required: true,
      trim: true,
    },

    processingVersion: {
      type: Number,
      default: 1,
      min: 1,
    },
  },
  {
    collection: "media",
  },
);

applyBaseSchema(MediaSchema);

MediaSchema.index({
  userId: 1,
  status: 1,
});

MediaSchema.index({
  uploadedByTravelerId: 1,
});

MediaSchema.index({
  tripId: 1,
});

MediaSchema.index({
  placeId: 1,
});

MediaSchema.index({
  mediaCollectionId: 1,
});

export type MediaDocument = InferSchemaType<typeof MediaSchema>;

export const MediaModel: Model<MediaDocument> = model<MediaDocument>(
  "Media",
  MediaSchema,
);
