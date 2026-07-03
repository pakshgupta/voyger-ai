import { Types } from "mongoose";
import { BaseEntity } from "../../common/database";
import { AIInsightType } from "./aiInsight.enums";

export interface AIInsight extends BaseEntity {
  userId: Types.ObjectId;
  tripId?: Types.ObjectId | null;
  type: AIInsightType;
  title: string;
  description: string;
  confidence: number;
}
