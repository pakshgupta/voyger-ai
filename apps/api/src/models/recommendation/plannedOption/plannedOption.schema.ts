import { Schema } from "mongoose";
import { MonitoringSubscription } from "./plannedOption.enums";

export const MonitoringConfigurationSchema = new Schema(
  {
    enabled: {
      type: Boolean,
      default: true,
    },

    subscriptions: [
      {
        type: String,
        enum: Object.values(MonitoringSubscription),
      },
    ],
  },
  {
    _id: false,
  },
);
