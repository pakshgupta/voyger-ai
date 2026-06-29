import { UUID } from "@/types";

export const tripKeys = {
  all: ["trips"] as const,

  lists: () => [...tripKeys.all, "list"] as const,

  details: () => [...tripKeys.all, "detail"] as const,

  detail: (id: UUID) => [...tripKeys.details(), id] as const,

  current: () => [...tripKeys.all, "current"] as const,

  today: () => [...tripKeys.all, "today"] as const,
};
