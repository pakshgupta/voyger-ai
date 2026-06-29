import { UUID } from "@/types";

export const memoryKeys = {
  all: ["memories"] as const,

  lists: () => [...memoryKeys.all, "list"] as const,

  detail: (id: UUID) => [...memoryKeys.all, id] as const,

  timeline: () => [...memoryKeys.all, "timeline"] as const,
};
