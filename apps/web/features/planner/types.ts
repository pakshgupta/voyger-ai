/** Shapes of the planner run API (`/planner/runs`). */

export interface PlanActivity {
  /** Wall-clock time as written by the planner, e.g. "09:30". */
  time: string;
  title: string;
  description: string;
  estimatedCost?: number;
}

export interface PlanDay {
  day: number;
  title: string;
  summary: string;
  activities: PlanActivity[];
}

export interface Plan {
  tripTitle: string;
  destination: string;
  summary: string;
  itinerary: PlanDay[];
  estimatedBudget?: number;
  travelTips: string[];
  packingHighlights: string[];
}

export type PlanRunStatus =
  | "drafting"
  | "awaiting_approval"
  | "approved"
  | "saved"
  | "rejected"
  | "failed";

export interface SavedTrip {
  tripId: string;
  stayId: string;
  status: string;
  totalDays: number;
  totalActivities: number;
}

export interface PlanRun {
  runId: string;
  status: PlanRunStatus;
  plan: Plan | null;
  /** Why the plan could not be produced (only when status is "failed"). */
  issues: string[];
  /** How many drafts the planner has produced so far. */
  generations: number;
  result: SavedTrip | null;
}

export type PlanDecision =
  | { approved: true }
  | { approved: false; feedback?: string };

export interface StartPlanBody {
  request: {
    destination: string;
    startDate: string;
    endDate: string;
    travelers: number;
    interests: string[];
    budget?: number;
  };
  currency: string;
}

/** Server limit on drafts per run (MAX_PLAN_GENERATIONS in the API). */
export const MAX_GENERATIONS = 3;
