import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { safetyService } from "@/services/safety";

import { safetyKeys } from "./keys";

export function useTripSafety(tripId: string | null) {
  return useQuery({
    queryKey: safetyKeys.trip(tripId ?? ""),
    queryFn: () => safetyService.forTrip(tripId!),
    enabled: Boolean(tripId),
    // Numbers and nearby places don't change during a visit.
    staleTime: 30 * 60 * 1000,
  });
}

export function useShareTrip(tripId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => safetyService.share(tripId),
    retry: false,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: safetyKeys.trip(tripId) }),
  });
}

export function useUnshareTrip(tripId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => safetyService.unshare(tripId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: safetyKeys.trip(tripId) }),
  });
}

export function useSharedTrip(token: string | null) {
  return useQuery({
    queryKey: safetyKeys.shared(token ?? ""),
    queryFn: () => safetyService.shared(token!),
    enabled: Boolean(token),
    retry: false,
  });
}
