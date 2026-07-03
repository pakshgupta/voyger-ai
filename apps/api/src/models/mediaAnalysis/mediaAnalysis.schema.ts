import { Schema } from "mongoose";

export const DetectedEntitySchema = new Schema(
  {
    name: {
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
    _id: false,
  },
);

export const MemoryCandidateSchema = new Schema(
  {
    observation: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
  },
  {
    _id: false,
  },
);
