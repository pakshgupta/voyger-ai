import type { CreateMemoryBody, Memory } from "@/features/memories/types";

import { request } from "../api";

import { memoryEndpoints } from "./endpoints";

export const memoryService = {
  list() {
    return request.get<Memory[]>(memoryEndpoints.root);
  },

  create(body: CreateMemoryBody) {
    return request.post<Memory, CreateMemoryBody>(memoryEndpoints.root, body);
  },

  remove(id: string) {
    return request.delete<unknown>(memoryEndpoints.details(id));
  },
};
