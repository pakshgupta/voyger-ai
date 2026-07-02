import { InferSchemaType, Model, Schema, model } from "mongoose";
import { applyBaseSchema } from "../../../common/database";
import {
  MonitoringSubscription,
  PlannedOptionStatus,
} from "./plannedOption.enums";
import { MonitoringConfigurationSchema } from "./plannedOption.schema";

const PlannedOptionSchema = new Schema(
  {
    recommendationId: {
      type: Schema.Types.ObjectId,
      ref: "Recommendation",
      required: true,
      index: true,
    },

    tripId: {
      type: Schema.Types.ObjectId,
      ref: "Trip",
      required: true,
      index: true,
    },

    placeId: {
      type: Schema.Types.ObjectId,
      ref: "Place",
      default: null,
      index: true,
    },

    status: {
      type: String,
      enum: Object.values(PlannedOptionStatus),
      default: PlannedOptionStatus.SAVED,
      required: true,
      index: true,
    },

    monitoring: {
      type: MonitoringConfigurationSchema,
      default: {
        enabled: true,
        subscriptions: [
          MonitoringSubscription.PRICE,
          MonitoringSubscription.AVAILABILITY,
          MonitoringSubscription.WEATHER,
        ],
      },
    },
  },
  {
    collection: "planned_options",
  },
);

applyBaseSchema(PlannedOptionSchema);

PlannedOptionSchema.index({
  tripId: 1,
  status: 1,
});

PlannedOptionSchema.index({
  recommendationId: 1,
});

PlannedOptionSchema.index({
  placeId: 1,
});

export type PlannedOptionDocument = InferSchemaType<typeof PlannedOptionSchema>;

export const PlannedOptionModel: Model<PlannedOptionDocument> =
  model<PlannedOptionDocument>("PlannedOption", PlannedOptionSchema);
