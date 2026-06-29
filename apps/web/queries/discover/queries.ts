import { useQuery } from "@tanstack/react-query";

import { discoverService } from "@/services/discover";

import { discoverKeys } from "./keys";

export function useDiscover() {
  return useQuery({
    queryKey: discoverKeys.home(),

    queryFn: discoverService.getDiscover,
  });
}
