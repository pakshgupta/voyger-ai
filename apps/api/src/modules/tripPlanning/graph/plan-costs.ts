import type { PlannerResponse } from 'src/modules/ai/agents/planner/planner.schema';
import type { TravelOption } from '../options/trip-options.types';

/**
 * The stay and the way there are costed once, apart from the activities.
 * Models still tend to put the hotel bill on "Check-in" and the fare on the
 * train or flight activity, which counts them twice and makes a plan that
 * fits look over budget. These clear such costs from the activities, so the
 * parts are only counted where they belong.
 */

const CHECK_IN_OUT = /\bcheck[\s-]?(in|out)\b/i;
const TRAVEL_WORDS =
  /\b(train|flight|fly|flying|airport|station|bus|volvo|cab|taxi|transfer|drive|driving|arriv\w*|depart\w*|journey|board\w*)\b/i;

/** Words in leg names that say nothing about where. */
const GENERIC = new Set([
  'the',
  'and',
  'then',
  'via',
  'from',
  'railway',
  'station',
  'airport',
  'international',
  'junction',
  'bus',
  'stand',
  'terminal',
  'city',
]);

/** "Dehradun Railway Station (DDN)" -> ["dehradun", "ddn"] */
function placeWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !GENERIC.has(w));
}

export function clearDoubleCounts(
  plan: PlannerResponse,
  travel?: Pick<TravelOption, 'legs'>,
  destination?: string,
): PlannerResponse {
  const last = plan.itinerary.length;
  // The destination itself is where the local trips start: a cab from
  // Mussoorie to Kempty Falls is sightseeing, not the journey.
  const local = new Set(placeWords(`${destination ?? ''} ${plan.destination}`));
  // The places the journey passes through: the origin and the hubs.
  const journeyPlaces = new Set(
    (travel?.legs ?? [])
      .flatMap((l) => [
        ...placeWords(l.from),
        ...placeWords(l.to),
        ...(l.hubCode ? [l.hubCode.toLowerCase()] : []),
      ])
      .filter((w) => !local.has(w)),
  );

  const isJourneyLeg = (day: number, title: string, description: string) => {
    if (!travel || (day !== 1 && day !== last)) return false;
    if (!TRAVEL_WORDS.test(title)) return false;
    const words = placeWords(`${title} ${description}`);
    return words.some((w) => journeyPlaces.has(w));
  };

  return {
    ...plan,
    itinerary: plan.itinerary.map((day) => ({
      ...day,
      activities: day.activities.map((activity) =>
        activity.estimatedCost &&
        (CHECK_IN_OUT.test(activity.title) ||
          isJourneyLeg(day.day, activity.title, activity.description))
          ? { ...activity, estimatedCost: null }
          : activity,
      ),
    })),
  };
}
