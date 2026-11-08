export const safetyKeys = {
  all: ["safety"] as const,

  trip: (tripId: string) => [...safetyKeys.all, "trip", tripId] as const,

  shared: (token: string) => [...safetyKeys.all, "shared", token] as const,
};
