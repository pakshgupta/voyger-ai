export const ROUTES = {
  HOME: "/",

  /** The signed-in dashboard. `HOME` is the marketing landing page. */
  DASHBOARD: "/home",

  DISCOVER: "/discover",

  PLANNER: "/plan",

  TRIP: "/trip",

  /** The trip in progress (or next), on the destination's clock. */
  TODAY: "/today",

  MEMORIES: "/memories",

  TRAVEL_DNA: "/travel-dna",

  COMPANION: "/companion",

  PROFILE: "/profile",

  SETTINGS: "/settings",

  LOGIN: "/login",

  SIGNUP: "/signup",
} as const;
