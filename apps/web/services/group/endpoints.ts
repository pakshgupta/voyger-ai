export const groupEndpoints = {
  group: (tripId: string) => `/trips/${tripId}/group`,
  invite: (tripId: string) => `/trips/${tripId}/invite`,
  member: (tripId: string, travelerId: string) =>
    `/trips/${tripId}/members/${travelerId}`,
  preview: (token: string) => `/invites/${encodeURIComponent(token)}`,
  accept: (token: string) => `/invites/${encodeURIComponent(token)}/accept`,
  expenses: (tripId: string) => `/trips/${tripId}/expenses`,
  expense: (tripId: string, expenseId: string) =>
    `/trips/${tripId}/expenses/${expenseId}`,
  settlements: (tripId: string) => `/trips/${tripId}/settlements`,
  polls: (tripId: string) => `/trips/${tripId}/polls`,
  vote: (tripId: string, pollId: string) =>
    `/trips/${tripId}/polls/${pollId}/vote`,
  close: (tripId: string, pollId: string) =>
    `/trips/${tripId}/polls/${pollId}/close`,
} as const;
