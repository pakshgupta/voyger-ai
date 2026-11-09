export const ROUTES = {
  HOME: "/",

  /** The signed-in dashboard. `HOME` is the marketing landing page. */
  DASHBOARD: "/home",

  DISCOVER: "/discover",

  PLANNER: "/plan",

  TRIP: "/trip",

  /** The trip in progress (or next), on the destination's clock. */
  TODAY: "/today",

  /** A shared trip's people, money and polls. */
  GROUP: "/group",

  /** Where an invite link lands. */
  JOIN: "/join",

  MEMORIES: "/memories",

  TRAVEL_DNA: "/travel-dna",

  COMPANION: "/companion",

  PROFILE: "/profile",

  SETTINGS: "/settings",

  LOGIN: "/login",

  SIGNUP: "/signup",
} as const;
