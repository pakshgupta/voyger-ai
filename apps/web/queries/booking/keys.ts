import { UUID } from "@/types";

export const bookingKeys = {
  all: ["bookings"] as const,

  lists: () => [...bookingKeys.all, "list"] as const,

  detail: (id: UUID) => [...bookingKeys.all, id] as const,

  upcoming: () => [...bookingKeys.all, "upcoming"] as const,
};
