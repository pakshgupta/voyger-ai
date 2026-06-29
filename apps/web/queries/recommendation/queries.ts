import { useQuery } from "@tanstack/react-query";

import { recommendationService } from "@/services/recommendation";

import { recommendationKeys } from "./keys";

export function useRecommendations() {
  return useQuery({
    queryKey: recommendationKeys.all,

    queryFn: recommendationService.getAll,
  });
}

export function useTopRecommendations() {
  return useQuery({
    queryKey: recommendationKeys.top(),

    queryFn: recommendationService.getTopRecommendations,
  });
}
