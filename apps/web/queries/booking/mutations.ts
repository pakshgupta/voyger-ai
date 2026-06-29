import { useMutation, useQueryClient } from "@tanstack/react-query";

import { UUID } from "@/types";

import { bookingService } from "@/services/booking";

import { invalidate } from "../common/invalidate";

import { bookingKeys } from "./keys";

export function useCancelBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: UUID) => bookingService.cancel(id),

    onSuccess() {
      invalidate(queryClient, bookingKeys.all);
    },
  });
}
