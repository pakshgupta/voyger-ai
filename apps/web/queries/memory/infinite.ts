import { useInfiniteQuery } from "@tanstack/react-query";

import { memoryService } from "@/services/memory";

import { memoryKeys } from "./keys";

export function useInfiniteMemories(search = "") {
  return useInfiniteQuery({
    queryKey: [...memoryKeys.infinite(), search],

    initialPageParam: null as string | null,

    queryFn: ({ pageParam }) =>
      memoryService.infinite({
        cursor: pageParam,
        search,
      }),

    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}
