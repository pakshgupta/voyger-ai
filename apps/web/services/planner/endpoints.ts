export const plannerEndpoints = {
  runs: "/planner/runs",

  run: (id: string) => `/planner/runs/${id}`,

  decision: (id: string) => `/planner/runs/${id}/decision`,

  budget: (id: string) => `/planner/runs/${id}/budget`,
} as const;
