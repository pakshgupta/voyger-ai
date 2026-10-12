import type { MemorySummary, TripSummary } from "@/features/home/types";
import { request } from "@/services/api";

import { dashboardEndpoints } from "./endpoints";

/**
 * The dashboard is composed from the trips and memories endpoints; there is
 * no aggregate `/dashboard` route, so each section loads (and fails) on its own.
 */
export const dashboardService = {
  trips() {
    return request.get<TripSummary[]>(dashboardEndpoints.trips);
  },

  memories() {
    return request.get<MemorySummary[]>(dashboardEndpoints.memories);
  },
};
