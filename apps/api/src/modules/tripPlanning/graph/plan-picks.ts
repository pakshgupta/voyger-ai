import type { TripOptions } from '../options/trip-options.types';
import type { PlanPicks } from './plannerGraph.schema';

export const hasPicks = (picks?: PlanPicks | null): picks is PlanPicks =>
  Boolean(
    picks &&
    (picks.hotelId ||
      picks.restaurantIds.length > 0 ||
      picks.placeIds.length > 0),
  );

/**
 * Turns what the traveler picked into precise instructions for the planner.
 * Ids are resolved against the run's own options, so a client can only point
 * at venues this run actually offered (unknown ids are ignored).
 */
export function picksToFeedback(
  picks: PlanPicks | null | undefined,
  options: TripOptions | null,
): string[] {
  if (!hasPicks(picks) || !options) return [];

  const hotel = picks.hotelId
    ? options.hotels.items.find((h) => h.id === picks.hotelId)
    : undefined;
  const restaurants = options.restaurants.items.filter((r) =>
    picks.restaurantIds.includes(r.id),
  );
  const places = options.places.items.filter((p) =>
    picks.placeIds.includes(p.id),
  );

  return [
    hotel
      ? `The traveler chose to stay at "${hotel.name}". Set "stay" to exactly this hotel and plan each day starting and ending near it.`
      : '',
    restaurants.length
      ? `The traveler picked these restaurants. Schedule each one exactly once as a meal, on a day when you are nearby: ${restaurants.map((r) => `"${r.name}"`).join(', ')}.`
      : '',
    places.length
      ? `The traveler picked these places. Include each one exactly once, grouped with nearby activities: ${places.map((p) => `"${p.name}"`).join(', ')}.`
      : '',
  ].filter(Boolean);
}
