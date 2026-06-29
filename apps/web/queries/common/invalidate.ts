import { QueryClient } from "@tanstack/react-query";

export async function invalidate(
  queryClient: QueryClient,
  queryKey: readonly unknown[],
) {
  await queryClient.invalidateQueries({
    queryKey,
  });
}

export async function invalidateMany(
  queryClient: QueryClient,
  queryKeys: readonly (readonly unknown[])[],
) {
  await Promise.all(
    queryKeys.map((queryKey) =>
      queryClient.invalidateQueries({
        queryKey,
      }),
    ),
  );
}
