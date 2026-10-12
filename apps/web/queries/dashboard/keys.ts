export const dashboardKeys = {
  all: ["dashboard"] as const,

  trips: () => [...dashboardKeys.all, "trips"] as const,

  memories: () => [...dashboardKeys.all, "memories"] as const,
};
