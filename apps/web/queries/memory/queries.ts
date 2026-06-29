import { memoryService } from "@/services/memory";
import { useQuery } from "@tanstack/react-query";

import { MemoryResponse } from "@/features/memories/types";
import { memoryKeys } from "./keys";

export function useMemoryOverview() {
  return useQuery<MemoryResponse>({
    queryKey: memoryKeys.overview(),

    queryFn: () => memoryService.overview(),
  });
}
