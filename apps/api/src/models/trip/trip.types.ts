import { Types } from "mongoose";
import { BaseEntity } from "../../common/database";
import { TripStatus, TripVisibility } from "./trip.enums";

export interface Trip extends BaseEntity {
  ownerUserId: Types.ObjectId;
  title: string;
  description?: string | null;
  coverMediaId?: Types.ObjectId | null;
  startDate: Date;
  endDate: Date;
  primaryPlaceId: Types.ObjectId;
  status: TripStatus;
  visibility: TripVisibility;
  budgetId?: Types.ObjectId | null;
  totalTravelers: number;
  totalStays: number;
  totalDays: number;
  totalActivities: number;
}
