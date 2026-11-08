import type {
  ShareLink,
  SharedTrip,
  TripSafety,
} from "@/features/safety/types";

import { request } from "../api";
import { safetyEndpoints } from "./endpoints";

export const safetyService = {
  forTrip(tripId: string) {
    return request.get<TripSafety>(safetyEndpoints.trip(tripId));
  },

  /** A new family link; any older one stops working. */
  share(tripId: string) {
    return request.post<ShareLink>(safetyEndpoints.share(tripId));
  },

  unshare(tripId: string) {
    return request.delete<void>(safetyEndpoints.share(tripId));
  },

  /** Public: what family sees through the link. */
  shared(token: string) {
    return request.get<SharedTrip>(safetyEndpoints.shared(token));
  },
};
