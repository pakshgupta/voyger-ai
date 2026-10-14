import { useQuery } from "@tanstack/react-query";

import { tripService } from "@/services/trip";

import { UUID } from "@/types";
import { tripKeys } from "./keys";

export function useItinerary(id: UUID | null) {
  return useQuery({
    queryKey: tripKeys.itinerary(id ?? ""),

    queryFn: () => tripService.itinerary(id as UUID),

    enabled: !!id,

    // A missing or foreign trip is a definite answer; don't retry it.
    retry: (count, error) =>
      (error as { response?: { status?: number } }).response?.status !== 404 &&
      count < 1,
  });
}

/** Live weather for a saved trip; changes slowly, so it is kept for an hour. */
export function useTripWeather(id: UUID | null, enabled = true) {
  return useQuery({
    queryKey: tripKeys.weather(id ?? ""),

    queryFn: () => tripService.weather(id as UUID),

    enabled: !!id && enabled,

    staleTime: 60 * 60 * 1000,

    retry: false,
  });
}
