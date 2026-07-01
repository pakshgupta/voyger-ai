import { InferSchemaType, Model, Schema, model } from "mongoose";
import { applyBaseSchema } from "../../common/database";
import {
  AccommodationPreference,
  BudgetPreference,
  MealPreference,
  TransportationPreference,
  TravelPace,
} from "./travelPreferences.enums";

const TravelPreferenceSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    travelPace: {
      type: String,
      enum: Object.values(TravelPace),
      default: TravelPace.BALANCED,
    },

    budget: {
      type: String,
      enum: Object.values(BudgetPreference),
      default: BudgetPreference.MID_RANGE,
    },

    accommodation: {
      type: String,
      enum: Object.values(AccommodationPreference),
      default: AccommodationPreference.ANY,
    },

    transportation: {
      type: String,
      enum: Object.values(TransportationPreference),
      default: TransportationPreference.ANY,
    },

    mealPreference: {
      type: String,
      enum: Object.values(MealPreference),
      default: MealPreference.ANY,
    },

    languages: {
      type: [String],
      default: [],
    },
    dreamDestinations: {
      type: [String],
      default: [],
    },
    accessibilityNeeds: {
      type: [String],
      default: [],
    },
    notificationsEnabled: {
      type: Boolean,
      default: true,
    },
  },
  {
    collection: "travel_preferences",
  },
);

applyBaseSchema(TravelPreferenceSchema);

TravelPreferenceSchema.index({
  budget: 1,
});

TravelPreferenceSchema.index({
  travelPace: 1,
});

export type TravelPreferenceDocument = InferSchemaType<
  typeof TravelPreferenceSchema
>;

export const TravelPreferenceModel: Model<TravelPreferenceDocument> =
  model<TravelPreferenceDocument>("TravelPreference", TravelPreferenceSchema);
