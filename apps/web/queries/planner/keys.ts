export const plannerKeys = {
  all: ["planner"] as const,

  progress: () => [...plannerKeys.all, "progress"] as const,
};
