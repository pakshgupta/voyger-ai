import { HydratedDocument, InferSchemaType, Schema } from 'mongoose';
import { applyBaseSchema } from '../../common/database';
import { MediaStatus, MediaType, StorageProvider } from './media.enums';

const MediaSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    uploadedByTravelerId: {
      type: Schema.Types.ObjectId,
      ref: 'Traveler',
      default: null,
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

    mediaCollectionId: {
      type: Schema.Types.ObjectId,
      ref: 'MediaCollection',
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

    /** The plan (place) on the trip this photo was taken at. */
    activityId: {
      type: Schema.Types.ObjectId,
      ref: 'Activity',
      default: null,
      index: true,
    },

    caption: {
      type: String,
      default: null,
      trim: true,
      maxlength: 300,
    },

    /** When the photo was taken, as the traveler's device reported it. */
    takenAt: {
      type: Date,
      default: null,
    },

    width: {
      type: Number,
      default: null,
    },

    height: {
      type: Number,
      default: null,
    },

    processingVersion: {
      type: Number,
      default: 1,
      min: 1,
    },
  },
  {
    collection: 'media',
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

export type Media = InferSchemaType<typeof MediaSchema>;
export type MediaDocument = HydratedDocument<Media>;
export { MediaSchema };
