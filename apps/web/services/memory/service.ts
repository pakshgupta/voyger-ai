import { Memory, UUID } from "@/types";

import { createCrudService, request } from "../api";

const crud = createCrudService<Memory>({
  root: "/memories",

  details: (id) => `/memories/${id}`,
});

export const memoryService = {
  ...crud,

  favorite(id: UUID) {
    return request.patch<Memory>(`/memories/${id}/favorite`);
  },

  timeline() {
    return request.get<Memory[]>("/memories/timeline");
  },
};
