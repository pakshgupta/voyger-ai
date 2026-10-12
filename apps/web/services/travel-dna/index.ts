import { isAxiosError } from "axios";

import type {
  TravelDNA,
  TravelDNAProposal,
  TravelDNATrait,
} from "@/features/travel-dna/types";

import { request } from "../api";

const AI_TIMEOUT = { timeout: 120_000 };

export const travelDNAService = {
  /** `null` means the traveler has no Travel DNA yet (a normal state). */
  async get(): Promise<TravelDNA | null> {
    try {
      return await request.get<TravelDNA>("/travel-dna/me");
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 404) return null;

      throw error;
    }
  },

  /** Voyager proposes traits from memories and reflections. Nothing is saved. */
  propose() {
    return request.post<TravelDNAProposal>(
      "/ai/travel-dna",
      {},
      AI_TIMEOUT,
    );
  },

  save(traits: TravelDNATrait[]) {
    return request.put<TravelDNA, { traits: TravelDNATrait[] }>(
      "/travel-dna/me",
      { traits },
    );
  },
};
