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

  isAuthenticated: boolean;

  login: (user: AuthUser) => void;

  logout: () => void;

  updateUser: (user: Partial<AuthUser>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,

      isAuthenticated: false,

      login: (user) =>
        set({
          user,
          isAuthenticated: true,
        }),

      logout: () =>
        set({
          user: null,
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
