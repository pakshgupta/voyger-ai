import { InferSchemaType, Model, Schema, model } from "mongoose";
import { applyBaseSchema } from "../../common/database";
import { TravelDNACategory } from "./travelDNA.enums";

const TravelDNATraitSchema = new Schema(
  {
    category: {
      type: String,
      enum: Object.values(TravelDNACategory),
      required: true,
    },

    score: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
  },
  {
    _id: false,
  },
);

const TravelDNASchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      unique: true,
      required: true,
    },

    traits: {
      type: [TravelDNATraitSchema],
      default: [],
    },

    version: {
      type: Number,
      default: 1,
    },

    lastCalculatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: "travel_dna",
  },
);

applyBaseSchema(TravelDNASchema);

export type TravelDNADocument = InferSchemaType<typeof TravelDNASchema>;

export const TravelDNAModel: Model<TravelDNADocument> = model(
  "TravelDNA",
  TravelDNASchema,
);
