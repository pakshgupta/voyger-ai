export const groupKeys = {
  all: ["group"] as const,

  group: (tripId: string) => [...groupKeys.all, "members", tripId] as const,

  expenses: (tripId: string) => [...groupKeys.all, "expenses", tripId] as const,

  polls: (tripId: string) => [...groupKeys.all, "polls", tripId] as const,

  invite: (token: string) => [...groupKeys.all, "invite", token] as const,
};
