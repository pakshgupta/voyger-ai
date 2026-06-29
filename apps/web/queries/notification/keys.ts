import { UUID } from "@/types";

export const notificationKeys = {
  all: ["notifications"] as const,

  unread: () => [...notificationKeys.all, "unread"] as const,

  detail: (id: UUID) => [...notificationKeys.all, id] as const,
};
