import { useQuery } from "@tanstack/react-query";

import { authService } from "@/services/auth";

import { authKeys } from "./keys";

export function useProfile() {
  return useQuery({
    queryKey: authKeys.profile(),

    queryFn: authService.profile,
  });
}
