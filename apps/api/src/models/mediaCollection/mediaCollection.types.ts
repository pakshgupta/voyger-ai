import { Types } from "mongoose";
import { BaseEntity } from "../../common/database";
import { MediaCollectionType } from "./mediaCollection.enums";

export interface MediaCollection extends BaseEntity {
  userId: Types.ObjectId;
  tripId?: Types.ObjectId | null;
  name: string;
  description?: string | null;
  type: MediaCollectionType;
  coverMediaId?: Types.ObjectId | null;
  generatedByAI: boolean;
  mediaCount: number;
}
