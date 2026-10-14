export const discoverKeys = {
  all: ["discover"] as const,

  home: (currency: string) => [...discoverKeys.all, "home", currency] as const,
};
