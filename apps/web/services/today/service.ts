import type { RethinkProposal, TodayView } from "@/features/today/types";

import { request } from "../api";
import { todayEndpoints } from "./endpoints";

export const todayService = {
  get() {
    return request.get<TodayView>(todayEndpoints.today);
  },

  setActivityDone(id: string, isCompleted: boolean) {
    return request.patch<unknown>(todayEndpoints.activity(id), { isCompleted });
  },

  setSkipped(id: string, skipped: boolean) {
    return request.patch<unknown>(todayEndpoints.activity(id), {
      status: skipped ? "skipped" : "planned",
    });
  },

  /** Running late: unstarted loose plans move later by `by` minutes. */
  shift(tripId: string, dayId: string, now: string, by: number) {
    return request.post<unknown>(todayEndpoints.shift(tripId, dayId), { now, by });
  },

  /** An AI call: give it time. */
  rethink(tripId: string, dayId: string, now: string, reason: string) {
    return request.post<RethinkProposal>(
      todayEndpoints.rethink(tripId, dayId),
      { now, reason },
      { timeout: 90_000 },
    );
  },

  accept(tripId: string, dayId: string, proposalId: string) {
    return request.post<{ skipped: number; added: number }>(
      todayEndpoints.accept(tripId, dayId, proposalId),
    );
  },
};
