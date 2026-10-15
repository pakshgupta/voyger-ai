import { useQuery } from "@tanstack/react-query";

import { notificationService } from "@/services/notification";

import { notificationKeys } from "./keys";

/** Reminders arrive in the background, so the count is polled. */
const POLL_MS = 60_000;

export function useNotifications(enabled = true) {
  return useQuery({
    queryKey: notificationKeys.list(),

    queryFn: notificationService.getAll,

    enabled,
  });
}

export function useUnreadCount() {
  return useQuery({
    queryKey: notificationKeys.unreadCount(),

    queryFn: notificationService.unreadCount,

    refetchInterval: POLL_MS,

    // A missing count shouldn't retry noisily every minute.
    retry: false,
  });
}
