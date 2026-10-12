import { useQuery } from "@tanstack/react-query";

import { dashboardService } from "@/services/dashboard/service";

import { dashboardKeys } from "./keys";

export function useDashboardTrips() {
  return useQuery({
    queryKey: dashboardKeys.trips(),

    queryFn: dashboardService.trips,
  });
}

export function useDashboardMemories() {
  return useQuery({
    queryKey: dashboardKeys.memories(),

    queryFn: dashboardService.memories,
  });
}
