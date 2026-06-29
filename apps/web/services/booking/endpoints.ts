import { UUID } from "@/types";

export const bookingEndpoints = {
  root: "/bookings",

  details: (id: UUID) => `/bookings/${id}`,

  upcoming: "/bookings/upcoming",

  cancel: (id: UUID) => `/bookings/${id}/cancel`,
} as const;
