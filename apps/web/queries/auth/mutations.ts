import { useMutation, useQueryClient } from "@tanstack/react-query";

import { User } from "@/types";

import { LoginDto, SignupDto, authService } from "@/services/auth";

import { invalidate } from "../common/invalidate";

import { authKeys } from "./keys";

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: LoginDto) => authService.login(body),

    onSuccess() {
      invalidate(queryClient, authKeys.all);
    },
  });
}

export function useSignup() {
  return useMutation({
    mutationFn: (body: SignupDto) => authService.signup(body),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authService.logout,

    onSuccess() {
      invalidate(queryClient, authKeys.all);
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: Partial<User>) => authService.updateProfile(body),

    onSuccess() {
      invalidate(queryClient, authKeys.profile());
    },
  });
}
