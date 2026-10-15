import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { layoutBody } from "@/features/trip/lib/day-layout";
import { tripService, type NewPlan, type PlanPatch } from "@/services/trip";

import { todayKeys } from "../today/keys";
import { tripKeys } from "./keys";

/** After any edit, the itinerary and Today come back from the server. */
function useRefresh(tripId: string) {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: tripKeys.itinerary(tripId) }),
      queryClient.invalidateQueries({ queryKey: todayKeys.all }),
    ]);
}

export function useSaveDayLayout(tripId: string) {
  const refresh = useRefresh(tripId);

  return useMutation({
    mutationFn: ({
      dayId,
      body,
    }: {
      dayId: string;
      body: ReturnType<typeof layoutBody>;
    }) => tripService.saveDayLayout(tripId, dayId, body),
    onSettled: refresh,
  });
}

export function useAddPlan(tripId: string) {
  const refresh = useRefresh(tripId);

  return useMutation({
    mutationFn: ({ dayId, plan }: { dayId: string; plan: NewPlan }) =>
      tripService.addPlan(tripId, dayId, plan),
    onSettled: refresh,
  });
}

export function useUpdatePlan(tripId: string) {
  const refresh = useRefresh(tripId);

  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: PlanPatch }) =>
      tripService.updatePlan(id, patch),
    onSettled: refresh,
  });
}

export function useRemovePlan(tripId: string) {
  const refresh = useRefresh(tripId);

  return useMutation({
    mutationFn: (id: string) => tripService.removePlan(id),
    onSettled: refresh,
  });
}
