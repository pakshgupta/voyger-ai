export const safetyEndpoints = {
  trip: (tripId: string) => `/trips/${tripId}/safety`,
  share: (tripId: string) => `/trips/${tripId}/share`,
  shared: (token: string) => `/shared/${encodeURIComponent(token)}`,
} as const;
