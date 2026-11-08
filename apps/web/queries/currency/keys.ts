export const currencyKeys = {
  all: ["currency"] as const,

  list: () => [...currencyKeys.all, "list"] as const,
};
