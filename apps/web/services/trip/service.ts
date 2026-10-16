import type { WeatherOutlook } from "@/features/planner/types";
import type { layoutBody } from "@/features/trip/lib/day-layout";
import type { Itinerary, TimeOfDay } from "@/features/trip/types";
import { UUID } from "@/types";

import { request } from "../api";

import { tripEndpoints } from "./endpoints";

export const tripService = {
  /** A trip with its stays, days and activities, in one request. */
  itinerary(id: UUID) {
    return request.get<Itinerary>(tripEndpoints.itinerary(id));
  },

  /** Current weather for the trip's dates (forecast, or last year's). */
  weather(id: UUID) {
    return request.get<WeatherOutlook>(tripEndpoints.weather(id));
  },

  /** Saves a day's plans in order; the API works out the loose times. */
  saveDayLayout(tripId: UUID, dayId: UUID, body: ReturnType<typeof layoutBody>) {
    return request.put<{ days: string[]; clashes: { id: string; with: string }[] }>(
      tripEndpoints.dayLayout(tripId, dayId),
      body,
    );
  },

  addPlan(tripId: UUID, dayId: UUID, body: NewPlan) {
    return request.post<{ _id: string }>(
      tripEndpoints.dayActivities(tripId, dayId),
      body,
    );
  },

  updatePlan(id: UUID, body: PlanPatch) {
    return request.patch<unknown>(tripEndpoints.activity(id), body);
  },

  removePlan(id: UUID) {
    return request.delete<unknown>(tripEndpoints.activity(id));
  },

  /** Deletes the trip and its plan; memories and photos are kept. */
  deleteTrip(id: UUID) {
    return request.delete<unknown>(tripEndpoints.details(id));
  },
};

export interface NewPlan {
  title: string;
  description?: string;
  timeOfDay: TimeOfDay;
  /** "HH:mm" to pin, or null to let it flow. */
  pinnedAt?: string | null;
  duration?: number;
}

export interface PlanPatch {
  title?: string;
  description?: string;
  /** "planned" | "skipped" */
  status?: string;
}
