export interface Activity {
  time: string;
  title: string;
  description: string;
  estimatedCost?: number;
}

export interface ItineraryDay {
  day: number;
  title: string;
  summary: string;
  activities: Activity[];
}

export interface PlannerResponse {
  tripTitle: string;
  destination: string;
  summary: string;
  itinerary: ItineraryDay[];
  estimatedBudget?: number;
  travelTips: string[];
  packingHighlights: string[];
}
