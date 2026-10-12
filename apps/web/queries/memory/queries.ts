import { useQuery } from "@tanstack/react-query";

import { memoryService } from "@/services/memory";

import { memoryKeys } from "./keys";

export function useMemories() {
  return useQuery({
    queryKey: memoryKeys.list(),

    queryFn: memoryService.list,
  });
}
