import { Types } from "mongoose";
import { BaseEntity } from "../../../common/database";
import { RecommendationSessionStatus } from "./recommendation-session.enums";

export interface RecommendationSession extends BaseEntity {
  userId: Types.ObjectId;
  tripId?: Types.ObjectId | null;
  prompt: string;
  status: RecommendationSessionStatus;
  completedAt?: Date | null;
}
