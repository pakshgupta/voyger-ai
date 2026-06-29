import { useQuery } from "@tanstack/react-query";

import { plannerService } from "@/services/planner";

import { plannerKeys } from "./keys";

export function usePlannerProgress() {
  return useQuery({
    queryKey: plannerKeys.progress(),

    queryFn: plannerService.getProgress,
  });
}
