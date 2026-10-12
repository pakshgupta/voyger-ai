import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import type { TravelDNATrait } from "@/features/travel-dna/types";
import { travelDNAService } from "@/services/travel-dna";

const travelDNAKeys = { all: ["travel-dna"] as const };

export function useTravelDNA() {
  return useQuery({
    queryKey: travelDNAKeys.all,

    queryFn: travelDNAService.get,
  });
}

/** A paid AI call: never retried automatically. */
export function useProposeTravelDNA() {
  return useMutation({
    mutationFn: () => travelDNAService.propose(),

    retry: false,
  });
}

export function useSaveTravelDNA() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (traits: TravelDNATrait[]) => travelDNAService.save(traits),

    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: travelDNAKeys.all });
    },
  });
}
