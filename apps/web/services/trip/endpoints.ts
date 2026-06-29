import { UUID } from "@/types";

export const tripEndpoints = {
  root: "/trips",

  details: (id: UUID) => `/trips/${id}`,

  today: "/trips/today",

  current: "/trips/current",

  start: (id: UUID) => `/trips/${id}/start`,

  finish: (id: UUID) => `/trips/${id}/finish`,
} as const;
