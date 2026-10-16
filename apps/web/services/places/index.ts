import { request } from "../api";

/** A town or city, as `GET /places/suggest` returns it. */
export interface PlaceSuggestion {
  /** "Mussoorie, Uttarakhand, India" */
  label: string;
  name: string;
  region?: string;
  country?: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
}

export const placesService = {
  suggest(q: string, signal?: AbortSignal) {
    return request.get<PlaceSuggestion[]>("/places/suggest", {
      params: { q },
      signal,
    });
  },
};
