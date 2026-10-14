import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { ProfileUpdate } from "@/features/profile/types";
import { profileService } from "@/services/profile";

export const profileKeys = { me: ["profile", "me"] as const };

export function useProfile() {
  return useQuery({
    queryKey: profileKeys.me,
    queryFn: profileService.get,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (changes: ProfileUpdate) => profileService.update(changes),

    onSuccess(profile) {
      queryClient.setQueryData(profileKeys.me, profile);
    },
  });
}
