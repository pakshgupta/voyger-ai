import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface AuthUser {
  id: string;

  firstName: string;

  lastName: string;

  email: string;

  avatar?: string;
}

interface AuthState {
  user: AuthUser | null;

  accessToken: string | null;

  isAuthenticated: boolean;

  login: (user: AuthUser, accessToken: string) => void;

  logout: () => void;

  updateUser: (user: Partial<AuthUser>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,

      accessToken: null,

      isAuthenticated: false,

      login: (user, accessToken) =>
        set({
          user,
          accessToken,
          isAuthenticated: true,
        }),

      logout: () =>
        set({
          user: null,
          accessToken: null,
          isAuthenticated: false,
        }),

      updateUser: (user) =>
        set((state) => ({
          user: state.user
            ? {
                ...state.user,
                ...user,
              }
            : null,
        })),
    }),
    {
      name: "voyager-auth",
    },
  ),
);
