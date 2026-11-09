import { MutationCache, QueryClient } from "@tanstack/react-query";

import { queryOptions } from "@/queries/common/options";
import { usageKeys } from "@/queries/usage/keys";

export const queryClient: QueryClient = new QueryClient({
  defaultOptions: queryOptions,
  mutationCache: new MutationCache({
    // Any change may have spent (or refunded) a free AI request; the count
    // refetches only where it's on screen.
    onSettled: () =>
      void queryClient.invalidateQueries({ queryKey: usageKeys.all }),
  }),
});
