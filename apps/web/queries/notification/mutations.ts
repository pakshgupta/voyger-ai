import { useMutation, useQueryClient } from "@tanstack/react-query";

import { notificationService } from "@/services/notification";

import { invalidate } from "../common/invalidate";

import { notificationKeys } from "./keys";

export function useMarkRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => notificationService.markRead(id),

    onSuccess() {
      invalidate(queryClient, notificationKeys.all);
    },
  });
}

export function useMarkAllRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: notificationService.markAllRead,

    onSuccess() {
      invalidate(queryClient, notificationKeys.all);
    },
  });
}
