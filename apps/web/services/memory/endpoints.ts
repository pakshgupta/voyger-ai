export const memoryEndpoints = {
  overview: "/memories",

  search: "/memories/search",

  collections: "/memories/collections",

  book: (tripId: string) => `/memories/${tripId}`,
};
