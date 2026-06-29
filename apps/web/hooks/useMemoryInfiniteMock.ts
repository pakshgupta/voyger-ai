import { memoryMock } from "@/features/memories/data/memory.mock";
import { useMemo } from "react";

export function useMemoryInfiniteMock() {
  const data = useMemo(
    () => ({
      pages: [
        {
          items: memoryMock.years,
          nextCursor: null,
          hasNextPage: false,
        },
      ],
    }),
    [],
  );

  return {
    data,

    fetchNextPage: () => {},

    hasNextPage: false,

    isFetchingNextPage: false,

    isLoading: false,
  };
}
