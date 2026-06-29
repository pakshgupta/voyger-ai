import { useMutation, useQueryClient } from "@tanstack/react-query";

import { UUID } from "@/types";

import { memoryService } from "@/services/memory";

import { memoryKeys } from "./keys";

import { invalidate } from "../common/invalidate";

export function useFavoriteMemory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: UUID) => memoryService.favorite(id),

    onSuccess() {
      invalidate(queryClient, memoryKeys.all);
    },
  });
}
