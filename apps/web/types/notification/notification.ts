import { ISODateString } from "@/types";

/** Mirrors the API's notification document. */
export type NotificationCategory =
  | "trip"
  | "reminder"
  | "weather"
  | "price"
  | "booking"
  | "memory"
  | "recommendation"
  | "system";

export type NotificationStatus = "unread" | "read" | "archived";

export interface NotificationAction {
  type: "trip" | "memory" | "recommendation" | "reminder" | "external" | "none";
  targetId: string | null;
  url: string | null;
  label: string | null;
}

export interface Notification {
  _id: string;
  tripId: string | null;
  category: NotificationCategory;
  priority: "low" | "medium" | "high" | "critical";
  title: string;
  message: string;
  action: NotificationAction | null;
  status: NotificationStatus;
  readAt: ISODateString | null;
  createdAt: ISODateString;
}
