import { useMutation } from "@tanstack/react-query";

import { PlannerState } from "@/types";

import { plannerService } from "@/services/planner";

export function useGenerateTrip() {
  return useMutation({
    mutationFn: (body: PlannerState) => plannerService.generate(body),
  });
}

export function useOptimizeTrip() {
  return useMutation({
    mutationFn: (body: PlannerState) => plannerService.optimize(body),
  });
}
