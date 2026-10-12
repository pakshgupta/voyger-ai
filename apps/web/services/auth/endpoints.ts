export const authEndpoints = {
  login: "/auth/login",

  signup: "/auth/register",

  logout: "/auth/logout",

  logoutAll: "/auth/logout-all",

  refresh: "/auth/refresh",

  profile: "/auth/me",
} as const;
