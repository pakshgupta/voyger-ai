import { useQuery } from "@tanstack/react-query";

import { UUID } from "@/types";

import { memoryService } from "@/services/memory";

import { memoryKeys } from "./keys";

export function useMemories() {
  return useQuery({
    queryKey: memoryKeys.lists(),

    queryFn: memoryService.getAll,
  });
}

export function useMemory(id: UUID) {
  return useQuery({
    queryKey: memoryKeys.detail(id),

    queryFn: () => memoryService.getById(id),

    enabled: !!id,
  });
}

export function useTimeline() {
  return useQuery({
    queryKey: memoryKeys.timeline(),

    queryFn: memoryService.timeline,
  });
}
