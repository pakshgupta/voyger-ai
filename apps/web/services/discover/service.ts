import type { DiscoverResult } from "@/features/discover/types";

import { request } from "../api";
import { discoverEndpoints } from "./endpoints";

/** Fresh ideas are a model call plus photo lookups. */
const AI_TIMEOUT = { timeout: 120_000 };

export const discoverService = {
  get(currency: string) {
    return request.get<DiscoverResult>(discoverEndpoints.home, {
      params: { currency },
      ...AI_TIMEOUT,
    });
  },

  refresh(currency: string) {
    return request.post<DiscoverResult>(
      discoverEndpoints.refresh,
      {},
      { params: { currency }, ...AI_TIMEOUT },
    );
  },
};
