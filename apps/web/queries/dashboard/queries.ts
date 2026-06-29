import { useQuery } from "@tanstack/react-query";

import { dashboardService } from "@/services/dashboard/service";
import { dashboardKeys } from "./keys";

export function useDashboard() {
  return useQuery({
    queryKey: dashboardKeys.home(),

    queryFn: dashboardService.getDashboard,
  });
}
