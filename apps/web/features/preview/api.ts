import { useQuery } from "@tanstack/react-query";

import { request } from "@/services/api";

import type { PreviewParams, TripPreview } from "./types";

export function useTripPreview(params: PreviewParams | null) {
  return useQuery({
    queryKey: ["preview", params],
    queryFn: () =>
      request.get<TripPreview>("/preview", {
        params: {
          from: params!.from,
          to: params!.to,
          days: params!.days,
          travelers: params!.travelers,
          ...(params!.budget && { budget: params!.budget }),
        },
      }),
    enabled: Boolean(params),
    retry: false,
    // Distances and fare tables don't change during a visit.
    staleTime: 30 * 60 * 1000,
  });
}
