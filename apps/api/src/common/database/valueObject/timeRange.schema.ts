import { Schema } from "mongoose";

export const TimeRangeSchema = new Schema(
  {
    start: {
      type: Date,
    },
    end: {
      type: Date,
    },
  },
  { _id: false },
);
