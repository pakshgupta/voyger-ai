import { User } from "@/types";

import { request } from "../api";

import { authEndpoints } from "./endpoints";

export interface LoginDto {
  email: string;

  password: string;
}

export interface SignupDto {
  email: string;

  password: string;

  confirmPassword: string;
}

/** What `/auth/me` returns: the session identity, not the full profile. */
export interface SessionUser {
  id: string;

  email: string;

  role: string;
}

/** Tokens live in HTTP-only cookies; the body only carries the user. */
export interface AuthResponse {
  user: User;
}

export const authService = {
  login(body: LoginDto) {
    return request.post<AuthResponse, LoginDto>(authEndpoints.login, body);
  },

  signup(body: SignupDto) {
    return request.post<AuthResponse, SignupDto>(authEndpoints.signup, body);
  },

  logout() {
    return request.post<void>(authEndpoints.logout);
  },

  logoutAll() {
    return request.post<void>(authEndpoints.logoutAll);
  },

  profile() {
    return request.get<SessionUser>(authEndpoints.profile);
  },
};
