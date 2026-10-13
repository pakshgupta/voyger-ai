import type { PlannerPlanInput } from 'src/modules/ai/agents/planner/planner.schema';
import type { DraftTripPlanInput } from '../schema/draft-trip-plan.schema';

const DAY_MS = 24 * 60 * 60 * 1000;
const BUDGET_TOLERANCE = 1.1;
export const MIN_ACTIVITIES_PER_DAY = 3;
const CLOCK_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Total days a request spans, both ends included. */
export function tripDays(
  request: Pick<DraftTripPlanInput, 'startDate' | 'endDate'>,
) {
  return (
    Math.round(
      (new Date(request.endDate).getTime() -
        new Date(request.startDate).getTime()) /
        DAY_MS,
    ) + 1
  );
}

/** Sum of every activity's estimated cost (unknown costs count as zero). */
export function planCost(plan: PlannerPlanInput): number {
  return plan.itinerary
    .flatMap((day) => day.activities)
    .reduce((sum, activity) => sum + (activity.estimatedCost ?? 0), 0);
}

/**
 * Deterministic checks on a generated plan. Returns human-readable issues
 * (also used as revision feedback for the planner); empty means acceptable.
 *
 * A plan must cover every day of the trip, each with enough activities at real
 * clock times in order. Costs are checked from the activities themselves, not
 * from the model's own "estimated budget", which is just a guess.
 */
export function validatePlan(
  plan: PlannerPlanInput,
  request: Pick<DraftTripPlanInput, 'startDate' | 'endDate' | 'budget'>,
): string[] {
  const issues: string[] = [];
  const total = tripDays(request);

  if (plan.itinerary.length !== total) {
    issues.push(
      `The itinerary has ${plan.itinerary.length} days but the trip spans ${total}. Provide exactly ${total} days, numbered 1 to ${total}.`,
    );
  }

  const numbers = plan.itinerary.map((day) => day.day).sort((a, b) => a - b);
  const duplicated = numbers.filter((n, i) => numbers.indexOf(n) !== i);
  if (duplicated.length) {
    issues.push(
      `Day ${[...new Set(duplicated)].join(', ')} appears more than once.`,
    );
  } else if (
    plan.itinerary.length === total &&
    numbers.some((n, i) => n !== i + 1)
  ) {
    issues.push(`Days must be numbered 1 to ${total} with none skipped.`);
  }

  for (const day of plan.itinerary) {
    if (day.activities.length < MIN_ACTIVITIES_PER_DAY) {
      issues.push(
        `Day ${day.day} has only ${day.activities.length} activities; plan at least ${MIN_ACTIVITIES_PER_DAY} with named places.`,
      );
    }

    const times = day.activities.map((a) => a.time);

    if (times.some((t) => !CLOCK_TIME.test(t))) {
      issues.push(
        `Day ${day.day} has times that are not HH:mm on a 24-hour clock (for example "Afternoon"); use values like "14:30".`,
      );
    } else if (times.some((t, i) => i > 0 && t < times[i - 1])) {
      issues.push(`Day ${day.day} activities are not in time order.`);
    }
  }

  const cost = planCost(plan);
  if (request.budget && cost > request.budget * BUDGET_TOLERANCE) {
    issues.push(
      `The activities add up to about ${Math.round(cost)}, above the traveler's budget of ${request.budget}.`,
    );
  }

  return issues;
}
