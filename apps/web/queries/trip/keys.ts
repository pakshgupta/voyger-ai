import { UUID } from "@/types";

export const tripKeys = {
  all: ["trips"] as const,

  itineraries: () => [...tripKeys.all, "itinerary"] as const,

  itinerary: (id: UUID) => [...tripKeys.itineraries(), id] as const,

  weather: (id: UUID) => [...tripKeys.all, "weather", id] as const,
};
