import { UUID } from "@/types";

export const tripEndpoints = {
  root: "/trips",

  details: (id: UUID) => `/trips/${id}`,

  itinerary: (id: UUID) => `/trips/${id}/itinerary`,

  weather: (id: UUID) => `/trips/${id}/weather`,

  dayLayout: (tripId: UUID, dayId: UUID) =>
    `/trips/${tripId}/days/${dayId}/layout`,

  dayActivities: (tripId: UUID, dayId: UUID) =>
    `/trips/${tripId}/days/${dayId}/activities`,

  activity: (id: UUID) => `/activities/${id}`,
} as const;
