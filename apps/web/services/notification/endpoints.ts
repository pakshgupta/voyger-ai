import { UUID } from "@/types";

export const notificationEndpoints = {
  root: "/notifications",

  details: (id: UUID) => `/notifications/${id}`,

  unread: "/notifications/unread",

  markAllRead: "/notifications/read-all",

  markRead: (id: UUID) => `/notifications/${id}/read`,
} as const;
