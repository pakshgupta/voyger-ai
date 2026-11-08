import type {
  BudgetAnswer,
  PlanDecision,
  PlanRun,
  StartPlanBody,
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

  /** Approve to save the trip, or reject (with feedback to get a revision). */
  decide(runId: string, decision: PlanDecision) {
    return request.post<PlanRun, PlanDecision>(
      plannerEndpoints.decision(runId),
      decision,
      AI_TIMEOUT,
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
