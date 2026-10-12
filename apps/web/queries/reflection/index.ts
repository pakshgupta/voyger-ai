import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import type {
  DraftReflectionBody,
  SaveReflectionBody,
} from "@/features/memories/types";
import { reflectionService } from "@/services/reflection";

const reflectionKeys = { all: ["reflections"] as const };

export function useReflections() {
  return useQuery({
    queryKey: reflectionKeys.all,

    queryFn: reflectionService.list,
  });
}

/** A paid AI call: never retried automatically. */
export function useDraftReflection() {
  return useMutation({
    mutationFn: (body: DraftReflectionBody) => reflectionService.draft(body),

    retry: false,
  });
}

export function useSaveReflection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: SaveReflectionBody) => reflectionService.save(body),

    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: reflectionKeys.all });
    },
  });
}

export function useDeleteReflection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => reflectionService.remove(id),

    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: reflectionKeys.all });
    },
  });
}
