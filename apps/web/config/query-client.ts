import { QueryClient } from "@tanstack/react-query";

import { queryOptions } from "@/queries/common/options";

export const queryClient = new QueryClient({
  defaultOptions: queryOptions,
});
