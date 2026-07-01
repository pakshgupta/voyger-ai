import { Types } from "mongoose";
import { BaseEntity } from "../../common/database";
import { StayLocationType } from "./stayLocation.enums";

export interface StayLocation extends BaseEntity {
  tripStayId: Types.ObjectId;
  name: string;
  type: StayLocationType;
  address: string;
  latitude: number;
  longitude: number;
  phoneNumber?: string | null;
  website?: string | null;
  checkInAt?: Date | null;
  checkOutAt?: Date | null;
  notes?: string | null;
}
