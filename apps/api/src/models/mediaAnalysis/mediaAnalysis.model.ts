import { InferSchemaType, Model, Schema, model } from "mongoose";
import { applyBaseSchema } from "../../common/database";
import { AnalysisStatus } from "./mediaAnalysis.enums";
import {
  DetectedEntitySchema,
  MemoryCandidateSchema,
} from "./mediaAnalysis.schema";

const MediaAnalysisSchema = new Schema(
  {
    mediaId: {
      type: Schema.Types.ObjectId,
      ref: "Media",
      required: true,
      unique: true,
    },

    status: {
      type: String,
      enum: Object.values(AnalysisStatus),
      required: true,
      default: AnalysisStatus.PENDING,
      index: true,
    },

    labels: {
      type: [DetectedEntitySchema],
      default: [],
    },

    landmarks: {
      type: [DetectedEntitySchema],
      default: [],
    },

    detectedPlaceId: {
      type: Schema.Types.ObjectId,
      ref: "Place",
      default: null,
      index: true,
    },

    caption: {
      type: String,
      default: null,
      trim: true,
      maxlength: 3000,
    },

    summary: {
      type: String,
      default: null,
      trim: true,
      maxlength: 5000,
    },

    memoryCandidates: {
      type: [MemoryCandidateSchema],
      default: [],
    },
  },
  {
    collection: "media_analysis",
  },
);

applyBaseSchema(MediaAnalysisSchema);

MediaAnalysisSchema.index({
  status: 1,
});

MediaAnalysisSchema.index({
  detectedPlaceId: 1,
});

export type MediaAnalysisDocument = InferSchemaType<typeof MediaAnalysisSchema>;

export const MediaAnalysisModel: Model<MediaAnalysisDocument> =
  model<MediaAnalysisDocument>("MediaAnalysis", MediaAnalysisSchema);
