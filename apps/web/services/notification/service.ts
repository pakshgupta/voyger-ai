import { Notification } from "@/types";

import { request } from "../api";

import { notificationEndpoints } from "./endpoints";

export const notificationService = {
  /** The latest 50, newest first. */
  getAll() {
    return request.get<Notification[]>(notificationEndpoints.root);
  },

  async unreadCount() {
    const { unread } = await request.get<{ unread: number }>(
      notificationEndpoints.unreadCount,
    );

    return unread;
  },

  markAllRead() {
    return request.patch<{ success: boolean }>(notificationEndpoints.markAllRead);
  },

  markRead(id: string) {
    return request.patch<Notification>(notificationEndpoints.markRead(id));
  },
};
