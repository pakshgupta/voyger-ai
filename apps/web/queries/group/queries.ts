import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type {
  AddExpenseBody,
  CreatePollBody,
  GroupExpenses,
  Poll,
  SettlementBody,
} from "@/features/group/types";
import { dashboardKeys } from "@/queries/dashboard";
import { groupService } from "@/services/group";

import { groupKeys } from "./keys";

export function useGroup(tripId: string | null) {
  return useQuery({
    queryKey: groupKeys.group(tripId ?? ""),
    queryFn: () => groupService.group(tripId!),
    enabled: Boolean(tripId),
  });
}

export function useCreateInvite(tripId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => groupService.invite(tripId),
    retry: false,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: groupKeys.group(tripId) }),
  });
}

export function useRevokeInvite(tripId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => groupService.revokeInvite(tripId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: groupKeys.group(tripId) }),
  });
}

/** The owner removes someone, or you leave (pass your own id). */
export function useRemoveMember(tripId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (travelerId: string) =>
      groupService.removeMember(tripId, travelerId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: groupKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
  });
}

export function useInvitePreview(token: string | null) {
  return useQuery({
    queryKey: groupKeys.invite(token ?? ""),
    queryFn: () => groupService.preview(token!),
    enabled: Boolean(token),
    retry: false,
  });
}

export function useAcceptInvite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (token: string) => groupService.accept(token),
    retry: false,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
  });
}

export function useGroupExpenses(tripId: string | null) {
  return useQuery({
    queryKey: groupKeys.expenses(tripId ?? ""),
    queryFn: () => groupService.expenses(tripId!),
    enabled: Boolean(tripId),
  });
}

/** Expense changes answer with the whole ledger; it replaces the cache. */
function useLedgerMutation<V>(
  tripId: string,
  run: (vars: V) => Promise<GroupExpenses>,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: run,
    onSuccess: (ledger) =>
      queryClient.setQueryData(groupKeys.expenses(tripId), ledger),
  });
}

export function useAddExpense(tripId: string) {
  return useLedgerMutation(tripId, (body: AddExpenseBody) =>
    groupService.addExpense(tripId, body),
  );
}

export function useSettle(tripId: string) {
  return useLedgerMutation(tripId, (body: SettlementBody) =>
    groupService.settle(tripId, body),
  );
}

export function useDeleteExpense(tripId: string) {
  return useLedgerMutation(tripId, (expenseId: string) =>
    groupService.deleteExpense(tripId, expenseId),
  );
}

export function usePolls(tripId: string | null) {
  return useQuery({
    queryKey: groupKeys.polls(tripId ?? ""),
    queryFn: () => groupService.polls(tripId!),
    enabled: Boolean(tripId),
  });
}

/** Poll changes answer with every poll; it replaces the cache. */
function usePollMutation<V>(tripId: string, run: (vars: V) => Promise<Poll[]>) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: run,
    onSuccess: (polls) =>
      queryClient.setQueryData(groupKeys.polls(tripId), polls),
  });
}

export function useCreatePoll(tripId: string) {
  return usePollMutation(tripId, (body: CreatePollBody) =>
    groupService.createPoll(tripId, body),
  );
}

export function useVote(tripId: string) {
  return usePollMutation(
    tripId,
    ({ pollId, optionId }: { pollId: string; optionId: string }) =>
      groupService.vote(tripId, pollId, optionId),
  );
}

export function useClosePoll(tripId: string) {
  return usePollMutation(tripId, (pollId: string) =>
    groupService.closePoll(tripId, pollId),
  );
}
