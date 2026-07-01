import { InferSchemaType, Model, Schema, model } from "mongoose";
import { applyBaseSchema } from "../../common/database";
import { StayLocationType } from "./stayLocation.enums";

const StayLocationSchema = new Schema(
  {
    tripStayId: {
      type: Schema.Types.ObjectId,
      ref: "TripStay",
      required: true,
      unique: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    type: {
      type: String,
      enum: Object.values(StayLocationType),
      required: true,
    },

    address: {
      type: String,
      required: true,
      trim: true,
    },

    latitude: {
      type: Number,
      required: true,
    },

    longitude: {
      type: Number,
      required: true,
    },

    phoneNumber: {
      type: String,
      default: null,
      trim: true,
    },

    website: {
      type: String,
      default: null,
      trim: true,
    },

    checkInAt: {
      type: Date,
      default: null,
    },

    checkOutAt: {
      type: Date,
      default: null,
    },

    notes: {
      type: String,
      default: null,
      maxlength: 1000,
      trim: true,
    },
  },
  {
    collection: "stay_locations",
  },
);

applyBaseSchema(StayLocationSchema);

StayLocationSchema.index({
  latitude: 1,
  longitude: 1,
});

export type StayLocationDocument = InferSchemaType<typeof StayLocationSchema>;

export const StayLocationModel: Model<StayLocationDocument> =
  model<StayLocationDocument>("StayLocation", StayLocationSchema);
