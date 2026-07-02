import { Types } from "mongoose";
import { BaseEntity } from "../../../common/database";
import {
  MonitoringSubscription,
  PlannedOptionStatus,
} from "./plannedOption.enums";

export interface MonitoringConfiguration {
  enabled: boolean;
  subscriptions: MonitoringSubscription[];
}

export interface PlannedOption extends BaseEntity {
  recommendationId: Types.ObjectId;
  tripId: Types.ObjectId;
  placeId?: Types.ObjectId | null;
  status: PlannedOptionStatus;
  monitoring: MonitoringConfiguration;
}
