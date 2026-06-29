import { useQuery } from "@tanstack/react-query";

import { notificationService } from "@/services/notification";

import { notificationKeys } from "./keys";

export function useNotifications() {
  return useQuery({
    queryKey: notificationKeys.all,

    queryFn: notificationService.getAll,
  });
}

export function useUnreadCount() {
  return useQuery({
    queryKey: notificationKeys.unread(),

    queryFn: notificationService.unread,
  });
}
