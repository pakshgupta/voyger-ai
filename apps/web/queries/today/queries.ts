import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { TodayView } from "@/features/today/types";
import { todayService } from "@/services/today";

import { tripKeys } from "../trip/keys";
import { todayKeys } from "./keys";

export function useToday() {
  return useQuery({
    queryKey: todayKeys.all,
    queryFn: todayService.get,
    // The day moves on; check back now and then while the page is open.
    refetchInterval: 10 * 60 * 1000,
  });
}

/** Ticks an activity off. Optimistic: the list updates at once. */
export function useSetActivityDone() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) =>
      todayService.setActivityDone(id, done),

    async onMutate({ id, done }) {
      await queryClient.cancelQueries({ queryKey: todayKeys.all });
      const previous = queryClient.getQueryData<TodayView>(todayKeys.all);

      queryClient.setQueryData<TodayView>(todayKeys.all, (view) => {
        if (!view || view.state === "none" || !view.today) return view;

        return {
          ...view,
          today: {
            ...view.today,
            activities: view.today.activities.map((a) =>
              a._id === id ? { ...a, isCompleted: done } : a,
            ),
          },
        };
      });

      return { previous };
    },

    onError(_error, _vars, context) {
      if (context?.previous) {
        queryClient.setQueryData(todayKeys.all, context.previous);
      }
    },

    onSettled() {
      void queryClient.invalidateQueries({ queryKey: todayKeys.all });
      void queryClient.invalidateQueries({ queryKey: tripKeys.itineraries() });
    },
  });
}

/** After a change to the day, Today and the trip page catch up. */
function useRefresh() {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: todayKeys.all }),
      queryClient.invalidateQueries({ queryKey: tripKeys.itineraries() }),
    ]);
}

export function useSkipActivity() {
  const refresh = useRefresh();

  return useMutation({
    mutationFn: ({ id, skipped }: { id: string; skipped: boolean }) =>
      todayService.setSkipped(id, skipped),
    onSettled: refresh,
  });
}

export function useShiftDay() {
  const refresh = useRefresh();

  return useMutation({
    mutationFn: (v: { tripId: string; dayId: string; now: string; by: number }) =>
      todayService.shift(v.tripId, v.dayId, v.now, v.by),
    onSettled: refresh,
  });
}

/** Asks for a proposal; a paid AI call, so never retried automatically. */
export function useRethinkDay() {
  return useMutation({
    mutationFn: (v: { tripId: string; dayId: string; now: string; reason: string }) =>
      todayService.rethink(v.tripId, v.dayId, v.now, v.reason),
    retry: false,
  });
}

export function useAcceptRethink() {
  const refresh = useRefresh();

  return useMutation({
    mutationFn: (v: { tripId: string; dayId: string; proposalId: string }) =>
      todayService.accept(v.tripId, v.dayId, v.proposalId),
    onSettled: refresh,
  });
}
