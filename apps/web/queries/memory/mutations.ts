import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { CreateMemoryBody } from "@/features/memories/types";
import { memoryService } from "@/services/memory";

import { dashboardKeys } from "../dashboard";

import { memoryKeys } from "./keys";

/** The dashboard shows recent memories, so it must refresh with this list. */
function useRefreshMemories() {
  const queryClient = useQueryClient();

  return () => {
    void queryClient.invalidateQueries({ queryKey: memoryKeys.all });
    void queryClient.invalidateQueries({ queryKey: dashboardKeys.memories() });
  };
}

export function useCreateMemory() {
  const refresh = useRefreshMemories();

  return useMutation({
    mutationFn: (body: CreateMemoryBody) => memoryService.create(body),

    onSuccess: refresh,
  });
}

export function useDeleteMemory() {
  const refresh = useRefreshMemories();

  return useMutation({
    mutationFn: (id: string) => memoryService.remove(id),

    onSuccess: refresh,
  });
}
