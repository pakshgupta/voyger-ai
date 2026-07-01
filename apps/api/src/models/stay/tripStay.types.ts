import { Types } from "mongoose";
import { BaseEntity } from "../../common/database";
import { TripStayStatus } from "./tripStay.enums";
export interface TripStay extends BaseEntity {
  tripId: Types.ObjectId;
  placeId: Types.ObjectId;
  stayLocationId?: Types.ObjectId | null;
  title: string;
  description?: string | null;
  coverMediaId?: Types.ObjectId | null;
  arrivalDate: Date;
  departureDate: Date;
  status: TripStayStatus;
  weatherSnapshotId?: Types.ObjectId | null;
  totalDays: number;
  totalActivities: number;
  sortOrder: number;
  planningNotes?: string | null;
}
