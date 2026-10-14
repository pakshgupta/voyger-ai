import type { WeatherOutlook } from "@/features/planner/types";
import type { Itinerary } from "@/features/trip/types";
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
};
