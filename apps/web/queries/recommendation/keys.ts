export const recommendationKeys = {
  all: ["recommendations"] as const,

  top: () => [...recommendationKeys.all, "top"] as const,
};
