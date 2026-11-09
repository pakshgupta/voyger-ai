import { request } from "../api";

export interface AiUsage {
  /** Admins: no limit. */
  unlimited: boolean;
  limit: number;
  used: number;
  remaining: number;
}

export const usageService = {
  /** How many free AI requests the account has left. */
  ai() {
    return request.get<AiUsage>("/ai/usage");
  },
};
