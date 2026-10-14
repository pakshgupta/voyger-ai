import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { discoverService } from "@/services/discover";

import { discoverKeys } from "./keys";

export function useDiscover(currency: string | undefined) {
  return useQuery({
    queryKey: discoverKeys.home(currency ?? ""),
    queryFn: () => discoverService.get(currency!),
    enabled: Boolean(currency),
    // The server caches ideas; there's no need to refetch on focus.
    staleTime: 30 * 60 * 1000,
    retry: false,
  });
}

/** A paid AI call: never retried automatically. */
export function useRefreshDiscover(currency: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => discoverService.refresh(currency!),
    retry: false,

    onSuccess(result) {
      queryClient.setQueryData(discoverKeys.home(currency ?? ""), result);
    },
  });
}
