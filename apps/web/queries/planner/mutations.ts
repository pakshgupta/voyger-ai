import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { PlanDecision, StartPlanBody } from "@/features/planner/types";
import { plannerService } from "@/services/planner";

import { dashboardKeys } from "../dashboard";
import { tripKeys } from "../trip";

export function useStartPlan() {
  return useMutation({
    mutationFn: (body: StartPlanBody) => plannerService.start(body),

    // Planning is not idempotent (each call is a paid model run); never retry.
    retry: false,
  });
}

export function useDecidePlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      runId,
      decision,
    }: {
      runId: string;
      decision: PlanDecision;
    }) => plannerService.decide(runId, decision),

    retry: false,

    onSuccess(run) {
      // A saved trip changes what the dashboard and trip screens show.
      if (run.status === "saved") {
        void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
        void queryClient.invalidateQueries({ queryKey: tripKeys.all });
      }
    },
  });
}
