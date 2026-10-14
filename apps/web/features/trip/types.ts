import type { TripStatus, TripSummary } from "@/features/home/types";
import type {
  PlanPicks,
  PlanStay,
  TripOptions,
} from "@/features/planner/types";

/** Response of `GET /trips/:id/itinerary`. */

export type ActivityCategory =
  | "food"
  | "culture"
  | "nature"
  | "adventure"
  | "shopping"
  | "transport"
  | "relaxation"
  | "nightlife"
  | "accommodation"
  | "other";

export interface ItineraryActivity {
  _id: string;
  tripDayId: string;
  title: string;
  description: string | null;
  category: ActivityCategory;
  type: string;
  status: string;
  /** Wall-clock time at the destination, stored as UTC. See lib/dates. */
  startTime: string;
  endTime: string;
  /** Minutes. */
  estimatedDuration: number;
  estimatedCost: { amount: number; currency: string };
  isCompleted: boolean;
  sortOrder: number;
}

export interface ItineraryDay {
  _id: string;
  stayId: string;
  /** Calendar date, UTC midnight. */
  date: string;
  dayNumber: number;
  title: string | null;
  summary: string | null;
  totalActivities: number;
  sortOrder: number;
  activities: ItineraryActivity[];
}

export interface ItineraryStay {
  _id: string;
  title: string;
  description: string | null;
  arrivalDate: string;
  departureDate: string;
  planningNotes: string | null;
  sortOrder: number;
  days: ItineraryDay[];
}

/** What the trip was planned from: kept so it shows what the review showed. */
export interface PlanContext {
  currency: string;
  stay: PlanStay | null;
  options: TripOptions | null;
  picks: PlanPicks | null;
}

export interface Itinerary {
  trip: TripSummary & { visibility: string; status: TripStatus };
  stays: ItineraryStay[];
  /** Null for trips saved before planning context was kept. */
  context?: PlanContext | null;
}
