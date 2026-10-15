export const mediaEndpoints = {
  root: "/media",

  upload: "/media/upload",

  details: (id: string) => `/media/${id}`,
} as const;
