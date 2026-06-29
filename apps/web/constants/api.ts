export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: "/auth/login",

    SIGNUP: "/auth/signup",

    LOGOUT: "/auth/logout",

    REFRESH: "/auth/refresh",

    PROFILE: "/auth/profile",
  },

  TRIPS: {
    ROOT: "/trips",

    DETAILS: (id: string) => `/trips/${id}`,

    TODAY: "/trips/today",
  },

  MEMORIES: {
    ROOT: "/memories",

    DETAILS: (id: string) => `/memories/${id}`,
  },

  RECOMMENDATIONS: {
    ROOT: "/recommendations",

    TOP: "/recommendations/top",
  },

  BOOKINGS: {
    ROOT: "/bookings",
  },

  NOTIFICATIONS: {
    ROOT: "/notifications",

    UNREAD: "/notifications/unread-count",
  },
} as const;
