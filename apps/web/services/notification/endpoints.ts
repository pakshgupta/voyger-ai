export const notificationEndpoints = {
  root: "/notifications",

  unreadCount: "/notifications/unread/count",

  markAllRead: "/notifications/read-all",

  markRead: (id: string) => `/notifications/${id}/read`,
} as const;
