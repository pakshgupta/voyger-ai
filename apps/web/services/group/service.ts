import type {
  AddExpenseBody,
  CreatePollBody,
  Group,
  GroupExpenses,
  InviteLink,
  InvitePreview,
  Poll,
  SettlementBody,
} from "@/features/group/types";

import { request } from "../api";
import { groupEndpoints } from "./endpoints";

export const groupService = {
  group(tripId: string) {
    return request.get<Group>(groupEndpoints.group(tripId));
  },

  /** A new invite link; any older one stops working. */
  invite(tripId: string) {
    return request.post<InviteLink>(groupEndpoints.invite(tripId));
  },

  revokeInvite(tripId: string) {
    return request.delete<void>(groupEndpoints.invite(tripId));
  },

  /** The owner removes someone, or a member leaves (their own id). */
  removeMember(tripId: string, travelerId: string) {
    return request.delete<void>(groupEndpoints.member(tripId, travelerId));
  },

  preview(token: string) {
    return request.get<InvitePreview>(groupEndpoints.preview(token));
  },

  accept(token: string) {
    return request.post<{ tripId: string }>(groupEndpoints.accept(token));
  },

  expenses(tripId: string) {
    return request.get<GroupExpenses>(groupEndpoints.expenses(tripId));
  },

  addExpense(tripId: string, body: AddExpenseBody) {
    return request.post<GroupExpenses, AddExpenseBody>(
      groupEndpoints.expenses(tripId),
      body,
    );
  },

  settle(tripId: string, body: SettlementBody) {
    return request.post<GroupExpenses, SettlementBody>(
      groupEndpoints.settlements(tripId),
      body,
    );
  },

  deleteExpense(tripId: string, expenseId: string) {
    return request.delete<GroupExpenses>(
      groupEndpoints.expense(tripId, expenseId),
    );
  },

  polls(tripId: string) {
    return request.get<Poll[]>(groupEndpoints.polls(tripId));
  },

  createPoll(tripId: string, body: CreatePollBody) {
    return request.post<Poll[], CreatePollBody>(
      groupEndpoints.polls(tripId),
      body,
    );
  },

  vote(tripId: string, pollId: string, optionId: string) {
    return request.post<Poll[], { optionId: string }>(
      groupEndpoints.vote(tripId, pollId),
      { optionId },
    );
  },

  closePoll(tripId: string, pollId: string) {
    return request.post<Poll[]>(groupEndpoints.close(tripId, pollId));
  },
};
