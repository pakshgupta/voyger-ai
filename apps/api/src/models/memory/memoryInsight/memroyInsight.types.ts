import { Types } from "mongoose";
import { BaseEntity } from "../../../common/database";
import { InsightCategory } from "./memoryInsight.enums";

export interface MemoryInsight extends BaseEntity {
  userId: Types.ObjectId;
  category: InsightCategory;
  observation: string;
  supportingMemoryIds: Types.ObjectId[];
  derivedFromTrips: Types.ObjectId[];
  confidence: number;
  lastVerifiedAt: Date;
}
