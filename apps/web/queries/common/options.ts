import { DefaultOptions } from "@tanstack/react-query";

export const queryOptions: DefaultOptions = {
  queries: {
    retry: 1,

    staleTime: 1000 * 60 * 5,

    gcTime: 1000 * 60 * 10,

    refetchOnWindowFocus: false,

    refetchOnReconnect: true,
  },

  mutations: {
    retry: 1,
  },
};
