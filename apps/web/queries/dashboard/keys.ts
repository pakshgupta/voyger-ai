export const dashboardKeys = {
  all: ["dashboard"] as const,

  home: () => ["dashboard", "home"] as const,
};
