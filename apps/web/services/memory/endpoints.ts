export const memoryEndpoints = {
  root: "/memories",

  details: (id: string) => `/memories/${id}`,
} as const;
