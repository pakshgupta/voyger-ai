import { useMutation } from "@tanstack/react-query";

import { recommendationService } from "@/services/recommendation";

export function useRefreshRecommendations() {
  return useMutation({
    mutationFn: recommendationService.refreshRecommendations,
  });
}
