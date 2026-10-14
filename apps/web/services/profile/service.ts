import type { Profile, ProfileUpdate } from "@/features/profile/types";

import { request } from "../api";

export const profileService = {
  get() {
    return request.get<Profile>("/profile/me");
  },

  update(changes: ProfileUpdate) {
    return request.put<Profile, ProfileUpdate>("/profile/me", changes);
  },
};
