import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Journey, UUID } from "@/types";

import { tripService } from "@/services/trip";

import { tripKeys } from "./keys";

export function useCreateTrip() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: Partial<Journey>) => tripService.create(body),

    onSuccess() {
      queryClient.invalidateQueries({
        queryKey: tripKeys.all,
      });
    },
  });
}

export function useUpdateTrip() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: UUID;

      body: Partial<Journey>;
    }) => tripService.update(id, body),

    onSuccess() {
      queryClient.invalidateQueries({
        queryKey: tripKeys.all,
      });
    },
  });
}

export function useDeleteTrip() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: tripService.delete,

    onSuccess() {
      queryClient.invalidateQueries({
        queryKey: tripKeys.all,
      });
    },
  });
}
