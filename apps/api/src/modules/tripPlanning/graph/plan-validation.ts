import type { PlannerPlanInput } from 'src/modules/ai/agents/planner/planner.schema';
import {
  BUDGET_TARGET,
  BUDGET_TOLERANCE,
  stayCostFor,
  type BudgetGuide,
} from '../options/budget';
import type { TravelOption } from '../options/trip-options.types';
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

const round = (n: number) => Math.round(n).toLocaleString('en-IN');

/**
 * What a plan costs in full: getting there and back (the high fare
 * estimate), the recommended stay, and every activity. Counted from the
 * parts, never from the model's own "estimated budget", which is a guess.
 */
export function planTotal(
  plan: PlannerPlanInput,
  guide?: Pick<BudgetGuide, 'hotels' | 'nights'> | null,
  travel?: Pick<TravelOption, 'fareHigh'>,
): { travel: number; stay: number; activities: number; total: number } {
  const activities = planCost(plan);
  // A listed price when there is one; else the planner's own estimate for a
  // place without one (hostels, guest houses).
  const listed = guide ? stayCostFor(plan.stay?.name, guide) : undefined;
  const estimated =
    plan.stay?.estimatedNightly && guide
      ? plan.stay.estimatedNightly * guide.nights
      : undefined;
  const stay = listed ?? estimated ?? 0;
  const fare = travel?.fareHigh ?? 0;

  return { travel: fare, stay, activities, total: fare + stay + activities };
}

/**
 * Problems with how the plan spends the budget. The budget is a ceiling: a
 * plan over it is sent back to be redone, and after the last attempt the run
 * fails with these reasons rather than showing a plan that doesn't fit.
 *
 * `guide` is worked out from what's left after travel, so its stay limit and
 * hotels marked as fitting already account for the fare.
 */
export function budgetIssues(
  plan: PlannerPlanInput,
  request: Pick<DraftTripPlanInput, 'budget'> & { currency?: string },
  guide?: BudgetGuide | null,
  travel?: Pick<TravelOption, 'fareHigh' | 'title'>,
): string[] {
  const budget = request.budget;
  if (!budget) return [];

  const currency = request.currency ? ` ${request.currency}` : '';
  const cost = planTotal(plan, guide, travel);
  const ceiling = budget * BUDGET_TOLERANCE;

  if (cost.total <= ceiling) return [];

  const over = cost.total - budget;
  const issues = [
    `The plan costs about ${round(cost.total)}${currency} in total (${[
      cost.travel ? `travel ${round(cost.travel)}` : '',
      cost.stay ? `stay ${round(cost.stay)}` : '',
      `activities and meals ${round(cost.activities)}`,
    ]
      .filter(Boolean)
      .join(
        ', ',
      )}), ${round(over)}${currency} over the budget of ${round(budget)}${currency}. The budget is a hard limit: bring the total under it.`,
  ];

  // A stay that already fits stays; only an expensive one gets alternatives.
  const stayFits = !guide || cost.stay <= guide.stayLimit;
  const cheaper = stayFits
    ? []
    : (guide?.hotels ?? []).filter((h) => h.fits && h.stay < cost.stay);

  if (cost.stay > 0 && cheaper.length) {
    issues.push(
      `The stay at ${plan.stay?.name} costs about ${round(cost.stay)}${currency}. Recommend one that fits, such as ${cheaper
        .slice(0, 3)
        .map((h) => `${h.name} (${round(h.stay)}${currency})`)
        .join(', ')}.`,
    );
  }

  // What's left for activities once travel and the stay are paid for.
  const stay = stayFits
    ? cost.stay
    : Math.max(...cheaper.map((h) => h.stay), 0) || cost.stay;
  const room = ceiling - cost.travel - stay;

  if (room > 0 && cost.activities > room) {
    issues.push(
      `Keep activities and meals under about ${round(room * BUDGET_TARGET)}${currency} for the whole trip (now ${round(cost.activities)}${currency}): cheaper local eateries, free sights and walks, shared or public transport.`,
    );
  }

  return issues;
}
