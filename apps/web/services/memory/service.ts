import {
  InfiniteMemoryResponse,
  MemoryResponse,
} from "@/features/memories/types";
import { request } from "@/services/api";
import { memoryEndpoints } from "./endpoints";

interface InfiniteParams {
  cursor?: string | null;

  search?: string;

  filter?: string | null;
}

export const memoryService = {
  overview() {
    return request.get<MemoryResponse>(memoryEndpoints.overview);
  },

  infinite(params: InfiniteParams) {
    const searchParams = new URLSearchParams();

    searchParams.set("limit", "10");

    if (params.cursor) {
      searchParams.set("cursor", params.cursor);
    }

    if (params.search) {
      searchParams.set("search", params.search);
    }

    if (params.filter) {
      searchParams.set("filter", params.filter);
    }

    return request.get<InfiniteMemoryResponse>(
      `${memoryEndpoints.overview}?${searchParams.toString()}`,
    );
  },
};
