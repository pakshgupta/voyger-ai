import { InferSchemaType, Model, Schema, model } from "mongoose";
import { applyBaseSchema } from "../../common/database";
import { TripStayStatus } from "./tripStay.enums";

const TripStaySchema = new Schema(
  {
    tripId: {
      type: Schema.Types.ObjectId,
      ref: "Trip",
      required: true,
      index: true,
    },

    placeId: {
      type: Schema.Types.ObjectId,
      ref: "Place",
      required: true,
      index: true,
    },

    stayLocationId: {
      type: Schema.Types.ObjectId,
      ref: "StayLocation",
      default: null,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    description: {
      type: String,
      default: null,
      trim: true,
      maxlength: 1000,
    },

    coverMediaId: {
      type: Schema.Types.ObjectId,
      ref: "Media",
      default: null,
    },

    arrivalDate: {
      type: Date,
      required: true,
    },

    departureDate: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: Object.values(TripStayStatus),
      default: TripStayStatus.PLANNED,
      index: true,
    },

    weatherSnapshotId: {
      type: Schema.Types.ObjectId,
      ref: "WeatherSnapshot",
      default: null,
    },

    totalDays: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalActivities: {
      type: Number,
      default: 0,
      min: 0,
    },

    sortOrder: {
      type: Number,
      required: true,
      min: 1,
    },
    planningNotes: {
      type: String,
      default: null,
    },
  },
  {
    collection: "trip_stays",
  },
);

applyBaseSchema(TripStaySchema);

TripStaySchema.index({
  tripId: 1,
  sortOrder: 1,
});

TripStaySchema.index({
  tripId: 1,
  arrivalDate: 1,
});

TripStaySchema.index({
  placeId: 1,
});

export type TripStayDocument = InferSchemaType<typeof TripStaySchema>;

export const TripStayModel: Model<TripStayDocument> = model<TripStayDocument>(
  "TripStay",
  TripStaySchema,
);
