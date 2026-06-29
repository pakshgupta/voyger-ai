export const discoverKeys = {
  all: ["discover"] as const,

  home: () => [...discoverKeys.all, "home"] as const,
};
