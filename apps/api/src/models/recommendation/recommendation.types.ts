import { Types } from "mongoose";
import { BaseEntity } from "../../common/database";
import { Money } from "../../common/database/valueObject/money.types";

import {
  RecommendationProvider,
  RecommendationType,
} from "./recommendation.enums";

export interface Recommendation extends BaseEntity {
  sessionId: Types.ObjectId;
  tripId?: Types.ObjectId | null;
  placeId?: Types.ObjectId | null;
  type: RecommendationType;
  provider: RecommendationProvider;
  providerResourceId?: string | null;
  title: string;
  description?: string | null;
  estimatedPrice?: Money | null;
  score: number;
  recommendationRank: number;
  reason: string;
}
