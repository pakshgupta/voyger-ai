export const queryOptions = {
  default: {
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  },

  realtime: {
    staleTime: 0,
    refetchInterval: 30_000,
  },

  static: {
    staleTime: 24 * 60 * 60 * 1000,
  },
};
