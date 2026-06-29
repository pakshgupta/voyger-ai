import { Notification, UUID } from "@/types";

import { createCrudService, request } from "../api";

import { notificationEndpoints } from "./endpoints";

const crud = createCrudService<Notification>({
  root: notificationEndpoints.root,

  details: notificationEndpoints.details,
});

export const notificationService = {
  ...crud,

  unread() {
    return request.get<number>(notificationEndpoints.unread);
  },

  markAllRead() {
    return request.patch<void>(notificationEndpoints.markAllRead);
  },

  markRead(id: UUID) {
    return request.patch<void>(notificationEndpoints.markRead(id));
  },
};
