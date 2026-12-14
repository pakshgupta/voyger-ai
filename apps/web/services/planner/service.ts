import type {
  BudgetAnswer,
  PlanDecision,
  PlanRun,
  PlanRunSummary,
  StartPlanBody,
  StayAnswer,
} from "@/features/planner/types";

import { request } from "../api";

import { plannerEndpoints } from "./endpoints";

/** Drafting a plan calls an AI model and can take a minute. */
const AI_TIMEOUT = { timeout: 120_000 };

export const plannerService = {
  /** Drafts and validates a plan, then waits for the traveler's decision. */
  start(body: StartPlanBody) {
    return request.post<PlanRun, StartPlanBody>(
      plannerEndpoints.runs,
      body,
      AI_TIMEOUT,
    );
  },

  get(runId: string) {
    return request.get<PlanRun>(plannerEndpoints.run(runId));
  },

  /** Unfinished runs, newest first, to continue from any tab or device. */
  active() {
    return request.get<PlanRunSummary[]>(plannerEndpoints.active);
  },

  /** Discards an unfinished run. */
  cancel(runId: string) {
    return request.delete<void>(plannerEndpoints.run(runId));
  },

  /** Approve to save the trip, or reject (with feedback to get a revision). */
  decide(runId: string, decision: PlanDecision) {
    return request.post<PlanRun, PlanDecision>(
      plannerEndpoints.decision(runId),
      decision,
      AI_TIMEOUT,
    );
  },

  /** Step 1: how to get there and back (or stop to change details). */
  answerTravel(runId: string, answer: BudgetAnswer) {
    return request.post<PlanRun, BudgetAnswer>(
      plannerEndpoints.travel(runId),
      answer,
    );
  },

  /** Step 2: where to stay, or `hotelId: null` to let Voyager choose. */
  answerStay(runId: string, answer: StayAnswer) {
    return request.post<PlanRun, StayAnswer>(
      plannerEndpoints.stay(runId),
      answer,
    );
  },

  /**
   * When the budget can't cover the trip: carry on with a way there that
   * fits (`travelId`), or stop to change the details.
   */
  answerBudget(runId: string, answer: BudgetAnswer) {
    return request.post<PlanRun, BudgetAnswer>(
      plannerEndpoints.budget(runId),
      answer,
    );
  },
};
