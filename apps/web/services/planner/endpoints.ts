export const plannerEndpoints = {
  runs: "/planner/runs",

  run: (id: string) => `/planner/runs/${id}`,

  decision: (id: string) => `/planner/runs/${id}/decision`,
} as const;
