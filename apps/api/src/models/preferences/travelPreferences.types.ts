import { Types } from "mongoose";
import { BaseEntity } from "../../common/database";
import {
  AccommodationPreference,
  BudgetPreference,
  MealPreference,
  TransportationPreference,
  TravelPace,
} from "./travelPreferences.enums";

export interface TravelPreference extends BaseEntity {
  userId: Types.ObjectId;
  travelPace: TravelPace;
  budget: BudgetPreference;
  accommodation: AccommodationPreference;
  transportation: TransportationPreference;
  mealPreference: MealPreference;
  languages: string[];
  dreamDestinations: string[];
  accessibilityNeeds: string[];
  notificationsEnabled: boolean;
}
