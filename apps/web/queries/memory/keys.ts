import { UUID } from "@/types";

export const memoryKeys = {
  all: ["memories"] as const,

  lists: () => [...memoryKeys.all, "list"] as const,

  detail: (id: UUID) => [...memoryKeys.all, id] as const,

  timeline: () => [...memoryKeys.all, "timeline"] as const,

  overview: () => [...memoryKeys.all, "overview"] as const,

  search: (query: string) => [...memoryKeys.all, "search", query] as const,

  infinite: () => [...memoryKeys.all, "infinite"] as const,
};
