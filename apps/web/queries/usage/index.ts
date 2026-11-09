import { useQuery } from "@tanstack/react-query";

import { usageService } from "@/services/usage";

import { usageKeys } from "./keys";

export { usageKeys };

export function useAiUsage() {
  return useQuery({
    queryKey: usageKeys.ai(),
    queryFn: usageService.ai,
    staleTime: 30_000,
  });
}
