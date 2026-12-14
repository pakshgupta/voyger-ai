import type { PlannerPlanInput } from 'src/modules/ai/agents/planner/planner.schema';
import type {
  PlaceOption,
  RestaurantOption,
  TripOptions,
} from '../options/trip-options.types';

/**
 * Checks every activity's venue against the venues fetched for this run, in
 * code. The model is shown each venue with a short id ("r3", "p2") and
 * returns it as `venueId`; nothing it says is trusted:
 * - a valid id whose venue the activity actually names is verified;
 * - otherwise the activity's text is matched against the lists by name (a
 *   repair in code, no model call);
 * - what still matches nothing keeps `venueId: null` and is shown as not
 *   verified.
 * A made-up id is dropped, never kept.
 *
 * Meals are the case that matters (a closed or invented restaurant), so a
 * meal at an unlisted restaurant is sent back to the model while drafts
 * remain, if the list is long enough to plan every meal from. On the last
 * draft, or with too few listed restaurants (small towns have thin live
 * data), it is kept and labelled instead of failing the run.
 */

/** With fewer listed restaurants than this, unlisted meals are allowed. */
export const MIN_RESTAURANTS_TO_ENFORCE = 5;
/** Issues listed in the feedback; the rest are summarised. */
const MAX_LISTED_ISSUES = 5;

export const restaurantRef = (index: number) => `r${index + 1}`;
export const placeRef = (index: number) => `p${index + 1}`;

const MEAL = /\b(breakfast|brunch|lunch|dinner|supper)\b/i;

type Venue =
  | ({ kind: 'restaurant'; ref: string } & RestaurantOption)
  | ({ kind: 'place'; ref: string } & PlaceOption);

export interface GroundingReport {
  /** Activities at a listed venue (by id or repaired by name). */
  verified: number;
  /** Of those, matched by name because the id was missing or wrong. */
  repaired: number;
  /** Ids the model returned that name no listed venue. */
  invalidIds: number;
  /** Meals not at a listed restaurant. */
  unlistedMeals: number;
  /** Activities in the plan. */
  total: number;
}

/** "Café de l'Ópera!" -> "cafe de l opera" (same as the web's matcher). */
export function normalise(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Names shorter than 4 letters are too ambiguous to match ("Bar"). */
function mentions(text: string, name: string) {
  const wanted = normalise(name);
  return wanted.length >= 4 && ` ${normalise(text)} `.includes(` ${wanted} `);
}

/** The listing name and its main part ("Solar - Cozinha" -> "Solar"). */
function namesOf(venue: Venue): string[] {
  const main = venue.name.split(/\s[-–|:]\s/)[0]?.trim();
  return main && main !== venue.name ? [venue.name, main] : [venue.name];
}

function venuesOf(options: TripOptions | null | undefined): Venue[] {
  if (!options) return [];

  return [
    ...options.restaurants.items.map((r, i) => ({
      ...r,
      kind: 'restaurant' as const,
      ref: restaurantRef(i),
    })),
    ...options.places.items.map((p, i) => ({
      ...p,
      kind: 'place' as const,
      ref: placeRef(i),
    })),
  ];
}

/** The most specific listed venue a text names. */
function byName(text: string, venues: Venue[]): Venue | undefined {
  let best: { venue: Venue; length: number } | undefined;

  for (const venue of venues) {
    for (const name of namesOf(venue)) {
      if (mentions(text, name) && name.length > (best?.length ?? 0)) {
        best = { venue, length: name.length };
      }
    }
  }

  return best?.venue;
}

const isMeal = (activity: { title: string; description: string }) =>
  MEAL.test(activity.title) || MEAL.test(activity.description);

/**
 * The plan with every `venueId` replaced by the listed venue's own id, or
 * null; plus what was found and the feedback for another draft.
 */
export function groundPlan<P extends PlannerPlanInput>(
  plan: P,
  options: TripOptions | null | undefined,
): { plan: P; report: GroundingReport; issues: string[] } {
  const venues = venuesOf(options);
  const report: GroundingReport = {
    verified: 0,
    repaired: 0,
    invalidIds: 0,
    unlistedMeals: 0,
    total: 0,
  };
  const unlisted: string[] = [];
  const enforceMeals =
    (options?.restaurants.items.length ?? 0) >= MIN_RESTAURANTS_TO_ENFORCE;

  const itinerary = plan.itinerary.map((day) => ({
    ...day,
    activities: day.activities.map((activity) => {
      report.total++;
      const text = `${activity.title} ${activity.description}`;
      const claimed = activity.venueId
        ? venues.find(
            (v) => v.ref === activity.venueId || v.id === activity.venueId,
          )
        : undefined;

      if (activity.venueId && !claimed) report.invalidIds++;

      // An id only counts if the activity really is at that venue.
      const confirmed =
        claimed && namesOf(claimed).some((name) => mentions(text, name))
          ? claimed
          : undefined;
      const venue =
        confirmed ?? byName(activity.title, venues) ?? byName(text, venues);

      if (venue) {
        report.verified++;
        if (!confirmed) report.repaired++;
      }

      const mealUnlisted = isMeal(activity) && venue?.kind !== 'restaurant';
      if (mealUnlisted) {
        report.unlistedMeals++;
        unlisted.push(`Day ${day.day}: "${activity.title}"`);
      }

      return { ...activity, venueId: venue?.id ?? null };
    }),
  }));

  const issues =
    enforceMeals && unlisted.length
      ? [
          `These meals are not at a listed restaurant: ${unlisted
            .slice(0, MAX_LISTED_ISSUES)
            .join('; ')}${
            unlisted.length > MAX_LISTED_ISSUES
              ? `; and ${unlisted.length - MAX_LISTED_ISSUES} more`
              : ''
          }. Use restaurants from the list for meals, with their venueId.`,
        ]
      : [];

  return { plan: { ...plan, itinerary }, report, issues };
}
