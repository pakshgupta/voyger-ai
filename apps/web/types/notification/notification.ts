import { ISODateString, UUID } from "@/types";

export type NotificationType =
  | "trip"
  | "memory"
  | "booking"
  | "planner"
  | "system";

export interface Notification {
  id: UUID;

  title: string;

  message: string;

  type: NotificationType;

  read: boolean;

  createdAt: ISODateString;
}
