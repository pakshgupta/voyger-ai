import type { TripNote } from "@/features/journal/types";
import type { CreateMemoryBody, Memory } from "@/features/memories/types";

import { request } from "../api";

import { memoryEndpoints } from "./endpoints";

export const memoryService = {
  list() {
    return request.get<Memory[]>(memoryEndpoints.root);
  },

  /** One trip's memories, including notes about its places. */
  forTrip(tripId: string) {
    return request.get<TripNote[]>(memoryEndpoints.forTrip(tripId));
  },

  create(body: CreateMemoryBody) {
    return request.post<Memory, CreateMemoryBody>(memoryEndpoints.root, body);
  },

  remove(id: string) {
    return request.delete<unknown>(memoryEndpoints.details(id));
  },
};
