import { QueryClient } from "@tanstack/react-query";

export function invalidate(
  queryClient: QueryClient,
  queryKey: readonly unknown[],
) {
  return queryClient.invalidateQueries({
    queryKey,
  });
}
