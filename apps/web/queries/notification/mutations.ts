import { useMutation, useQueryClient } from "@tanstack/react-query";

import { UUID } from "@/types";

import { notificationService } from "@/services/notification";

import { invalidate } from "../common/invalidate";

import { notificationKeys } from "./keys";

export function useMarkRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: UUID) => notificationService.markRead(id),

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
