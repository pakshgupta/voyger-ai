import { UUID } from "@/types";

export const tripEndpoints = {
  root: "/trips",

  details: (id: UUID) => `/trips/${id}`,

  itinerary: (id: UUID) => `/trips/${id}/itinerary`,

  weather: (id: UUID) => `/trips/${id}/weather`,
} as const;
