export const memoryKeys = {
  all: ["memories"] as const,

  list: () => [...memoryKeys.all, "list"] as const,
};
