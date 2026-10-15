export const memoryEndpoints = {
  root: "/memories",

  details: (id: string) => `/memories/${id}`,

  forTrip: (tripId: string) => `/memories/trip/${tripId}`,
} as const;
