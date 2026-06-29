import { discoverMock } from "@/features/discover/data/discover.mock";

import type { DiscoverData } from "@/features/discover/types";

export const discoverService = {
  async getDiscover(): Promise<DiscoverData> {
    return Promise.resolve(discoverMock);
  },
};
