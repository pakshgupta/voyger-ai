export const usageKeys = {
  all: ["usage"] as const,

  ai: () => [...usageKeys.all, "ai"] as const,
};
