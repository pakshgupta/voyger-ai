import { useQuery } from "@tanstack/react-query";

import { tripService } from "@/services/trip";

import { UUID } from "@/types";
import { tripKeys } from "./keys";

export function useTrips() {
  return useQuery({
    queryKey: tripKeys.lists(),

    queryFn: tripService.getAll,
  });
}

export function useTrip(id: UUID) {
  return useQuery({
    queryKey: tripKeys.detail(id),

    queryFn: () => tripService.getById(id),

    enabled: !!id,
  });
}

export function useCurrentTrip() {
  return useQuery({
    queryKey: tripKeys.current(),

    queryFn: tripService.getCurrentTrip,
  });
}

export function useTodayTrip() {
  return useQuery({
    queryKey: tripKeys.today(),

    queryFn: tripService.getTodayTrip,
  });
}
