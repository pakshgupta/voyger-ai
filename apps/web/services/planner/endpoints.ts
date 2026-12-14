export const plannerEndpoints = {
  runs: "/planner/runs",

  active: "/planner/runs/active",

  run: (id: string) => `/planner/runs/${id}`,

  decision: (id: string) => `/planner/runs/${id}/decision`,

  budget: (id: string) => `/planner/runs/${id}/budget`,

  travel: (id: string) => `/planner/runs/${id}/travel`,

  stay: (id: string) => `/planner/runs/${id}/stay`,
} as const;
