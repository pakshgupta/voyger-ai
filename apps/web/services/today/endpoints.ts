export const todayEndpoints = {
  today: "/today",

  activity: (id: string) => `/activities/${id}`,

  shift: (tripId: string, dayId: string) =>
    `/trips/${tripId}/days/${dayId}/shift`,

  rethink: (tripId: string, dayId: string) =>
    `/trips/${tripId}/days/${dayId}/rethink`,

  accept: (tripId: string, dayId: string, proposalId: string) =>
    `/trips/${tripId}/days/${dayId}/rethink/${proposalId}/accept`,
} as const;
