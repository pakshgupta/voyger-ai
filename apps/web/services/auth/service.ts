import { User } from "@/types";

import { request } from "../api";

import { authEndpoints } from "./endpoints";

export interface LoginDto {
  email: string;

  password: string;
}

export interface SignupDto {
  firstName: string;

  lastName: string;

  email: string;

  password: string;
}

export interface AuthResponse {
  user: User;

  accessToken: string;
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

  refresh() {
    return request.post<AuthResponse>(authEndpoints.refresh);
  },

  profile() {
    return request.get<User>(authEndpoints.profile);
  },

  updateProfile(body: Partial<User>) {
    return request.patch<User, Partial<User>>(
      authEndpoints.updateProfile,
      body,
    );
  },
};
