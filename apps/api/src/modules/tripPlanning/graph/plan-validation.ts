import type { PlannerResponse } from 'src/modules/ai/agents/planner/planner.schema';
import type { DraftTripPlanInput } from '../schema/draft-trip-plan.schema';

const DAY_MS = 24 * 60 * 60 * 1000;
const BUDGET_TOLERANCE = 1.1;

/**
 * Deterministic checks on a generated plan. Returns human-readable issues
 * (also used as revision feedback for the planner); empty means acceptable.
 */
export function validatePlan(
  plan: PlannerResponse,
  request: Pick<DraftTripPlanInput, 'startDate' | 'endDate' | 'budget'>,
): string[] {
  const issues: string[] = [];
  const tripDays =
    Math.round(
      (new Date(request.endDate).getTime() -
        new Date(request.startDate).getTime()) /
        DAY_MS,
    ) + 1;

  if (plan.itinerary.length === 0) {
    issues.push('The itinerary has no days.');
  }

  if (plan.itinerary.length > tripDays) {
    issues.push(
      `The itinerary has ${plan.itinerary.length} days but the trip only spans ${tripDays}.`,
    );
  }

  const seen = new Set<number>();
  for (const day of plan.itinerary) {
    if (seen.has(day.day)) {
      issues.push(`Day ${day.day} appears more than once.`);
    }
    seen.add(day.day);

    if (day.activities.length === 0) {
      issues.push(`Day ${day.day} has no activities.`);
    }
  }

  if (
    request.budget &&
    plan.estimatedBudget &&
    plan.estimatedBudget > request.budget * BUDGET_TOLERANCE
  ) {
    issues.push(
      `The estimated budget ${plan.estimatedBudget} exceeds the traveler budget ${request.budget}.`,
    );
  }

  return issues;
}
