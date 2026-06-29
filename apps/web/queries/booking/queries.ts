import { useQuery } from "@tanstack/react-query";

import { UUID } from "@/types";

import { bookingService } from "@/services/booking";

import { bookingKeys } from "./keys";

export function useBookings() {
  return useQuery({
    queryKey: bookingKeys.lists(),

    queryFn: bookingService.getAll,
  });
}

export function useBooking(id: UUID) {
  return useQuery({
    queryKey: bookingKeys.detail(id),

    queryFn: () => bookingService.getById(id),

    enabled: !!id,
  });
}

export function useUpcomingBookings() {
  return useQuery({
    queryKey: bookingKeys.upcoming(),

    queryFn: bookingService.upcoming,
  });
}
