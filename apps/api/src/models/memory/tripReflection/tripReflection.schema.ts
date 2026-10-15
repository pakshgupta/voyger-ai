import { Schema } from 'mongoose';

export const TimelineEventSchema = new Schema(
  {
    day: {
      type: Number,
      required: true,
      min: 1,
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
      maxlength: 1000,
    },
  },
  {
    _id: false,
  },
);

export const ReflectionItemSchema = new Schema(
  {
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
      maxlength: 1000,
    },
  },
  {
    _id: false,
  },
);
