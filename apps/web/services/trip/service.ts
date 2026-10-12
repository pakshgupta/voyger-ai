import type { Itinerary } from "@/features/trip/types";
import { UUID } from "@/types";

import { request } from "../api";

import { tripEndpoints } from "./endpoints";

export const tripService = {
  /** A trip with its stays, days and activities, in one request. */
  itinerary(id: UUID) {
    return request.get<Itinerary>(tripEndpoints.itinerary(id));
  },
};
