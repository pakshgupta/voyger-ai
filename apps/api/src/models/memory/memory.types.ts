import { Types } from "mongoose";
import { BaseEntity } from "../../common/database";
import { MemoryImportance, MemorySource, MemoryType } from "./memory.enums";

export interface Memory extends BaseEntity {
  userId: Types.ObjectId;
  tripId?: Types.ObjectId | null;
  placeId?: Types.ObjectId | null;
  mediaId?: Types.ObjectId | null;
  type: MemoryType;
  source: MemorySource;
  observation: string;
  tags: string[];
  importance: MemoryImportance;
  confidence?: number | null;
  isArchived: boolean;
}
