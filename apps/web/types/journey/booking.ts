import { ISODateString, Url } from "@/types";

export type BookingType =
  | "flight"
  | "hotel"
  | "restaurant"
  | "activity"
  | "transport";

export type BookingStatus = "pending" | "confirmed" | "cancelled";

export interface Booking {
  id: string;

  type: BookingType;

  provider: string;

  title: string;

  confirmationNumber?: string;

  bookingReference?: string;

  bookingDate: ISODateString;

  status: BookingStatus;

  deepLink?: Url;
}
