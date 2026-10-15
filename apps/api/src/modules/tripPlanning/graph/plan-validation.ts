import type { PlannerPlanInput } from 'src/modules/ai/agents/planner/planner.schema';
import {
  BUDGET_TOLERANCE,
  stayCostFor,
  type BudgetGuide,
} from '../options/budget';
import type { DraftTripPlanInput } from '../schema/draft-trip-plan.schema';

const DAY_MS = 24 * 60 * 60 * 1000;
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
 * clock times in order. These are hard rules; the budget is checked
 * separately (`budgetIssues`) because a traveler may knowingly go over it.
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

  return issues;
}

const round = (n: number) => Math.round(n).toLocaleString('en-US');

/**
 * Whether the plan fits the budget, counting the recommended hotel's stay as
 * well as the activities (from the activities themselves, not the model's
 * own "estimated budget", which is just a guess). Only problems the planner
 * can fix are reported: a cheaper hotel that fits, or activities to trim. A
 * budget below even the cheapest stay is left for the summary to say.
 */
export function budgetIssues(
  plan: PlannerPlanInput,
  request: Pick<DraftTripPlanInput, 'budget'> & { currency?: string },
  guide?: BudgetGuide | null,
): string[] {
  const budget = request.budget;
  if (!budget) return [];

  const currency = request.currency ? ` ${request.currency}` : '';
  const activities = planCost(plan);
  // A listed price when there is one; else the planner's own estimate for a
  // place without one (hostels, guest houses).
  const listed = guide ? stayCostFor(plan.stay?.name, guide) : undefined;
  const estimated =
    plan.stay?.estimatedNightly && guide
      ? plan.stay.estimatedNightly * guide.nights
      : undefined;
  const stay = listed ?? estimated ?? 0;
  const total = activities + stay;

  if (total <= budget * BUDGET_TOLERANCE) return [];

  // A stay that already fits stays; only an expensive one gets alternatives.
  const stayFits = !guide || stay <= guide.stayLimit;
  const cheaper = stayFits
    ? []
    : (guide?.hotels ?? []).filter((h) => h.fits && h.stay < stay);
  const issues: string[] = [];

  if (stay > 0 && cheaper.length) {
    issues.push(
      `The stay at ${plan.stay?.name} costs about ${round(stay)}${currency} and the whole plan about ${round(total)}${currency}, over the budget of ${round(budget)}${currency}. Recommend a hotel that fits, such as ${cheaper
        .slice(0, 3)
        .map((h) => `${h.name} (${round(h.stay)}${currency})`)
        .join(', ')}.`,
    );
  }

  if (!stay) {
    issues.push(
      `The activities add up to about ${round(activities)}${currency}, above the traveler's budget of ${round(budget)}${currency}.`,
    );
    return issues;
  }

  // What's left for activities once the stay is paid for: this one if it
  // fits, otherwise the dearest alternative suggested.
  const room =
    budget * BUDGET_TOLERANCE -
    (stayFits ? stay : Math.max(...cheaper.map((h) => h.stay), 0) || stay);
  if (room > 0 && activities > room) {
    issues.push(
      `The activities and meals add up to about ${round(activities)}${currency}; with the stay, keep them under about ${round(room)}${currency} (cheaper restaurants, free sights).`,
    );
  }

  return issues;
}
