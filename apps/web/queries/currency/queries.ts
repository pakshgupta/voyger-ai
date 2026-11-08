import { useQuery } from "@tanstack/react-query";

import { currencyService } from "@/services/currency";

import { currencyKeys } from "./keys";

/** The list barely changes: fetch it once a session. */
export function useCurrencies() {
  return useQuery({
    queryKey: currencyKeys.list(),
    queryFn: () => currencyService.list(),
    staleTime: Infinity,
    gcTime: Infinity,
  });
}
