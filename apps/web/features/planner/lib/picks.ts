import type {
  HotelOption,
  Plan,
  PlaceOption,
  PlanPicks,
  RestaurantOption,
  TripOptions,
} from "../types";
import { tripLength } from "./plan";

export type Venue =
  | ({ kind: "hotel" } & HotelOption)
  | ({ kind: "restaurant" } & RestaurantOption)
  | ({ kind: "place" } & PlaceOption);

export const EMPTY_PICKS: PlanPicks = {
  hotelId: null,
  restaurantIds: [],
  placeIds: [],
};

/** "Café de l'Ópera!" -> "cafe de l opera" */
export function normalise(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Whether an itinerary line mentions a venue. Names shorter than 4 letters
 * are too ambiguous to match ("Bar", "Ya").
 */
export function mentions(text: string, venueName: string): boolean {
  const name = normalise(venueName);

  if (name.length < 4) return false;

  return ` ${normalise(text)} `.includes(` ${name} `);
}

/** Every venue in the options, tagged by kind. */
export function allVenues(options: TripOptions | null): Venue[] {
  if (!options) return [];

  return [
    ...options.hotels.items.map((h) => ({ ...h, kind: "hotel" as const })),
    ...options.restaurants.items.map((r) => ({
      ...r,
      kind: "restaurant" as const,
    })),
    ...options.places.items.map((p) => ({ ...p, kind: "place" as const })),
  ];
}

/**
 * Names a plan may use for a venue: the full listing name and its main part
 * ("Solar de Lisboa - Cozinha Tradicional" -> "Solar de Lisboa").
 */
function namesOf(venue: Venue): string[] {
  const main = venue.name.split(/\s[-–|:]\s/)[0]?.trim();

  return main && main !== venue.name ? [venue.name, main] : [venue.name];
}

/** The most specific venue a text mentions ("Lisbon Cathedral" over "Lisbon"). */
function bestMatch(text: string, venues: Venue[]): Venue | undefined {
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

/**
 * The venue an activity is at, if it is one of the live options. The id the
 * server verified wins; plans from before venue checks (and stays, which
 * have no id) are matched by name.
 */
export function venueFor(
  activity: { title: string; description: string; venueId?: string | null },
  venues: Venue[],
): Venue | undefined {
  if (activity.venueId) {
    const verified = venues.find((v) => v.id === activity.venueId);
    if (verified) return verified;
  }

  // The title is the strongest signal; fall back to the description.
  return (
    bestMatch(activity.title, venues) ?? bestMatch(activity.description, venues)
  );
}

const MEAL = /\b(breakfast|brunch|lunch|dinner|supper)\b/i;

/**
 * A meal the server checked and found at no listed restaurant: real as far as
 * the model knows, but not confirmed open by live data. (Same rule as the
 * API's plan-grounding.ts.)
 */
export function isUnverifiedMeal(activity: {
  title: string;
  description: string;
  venueId?: string | null;
}): boolean {
  return (
    activity.venueId === null &&
    (MEAL.test(activity.title) || MEAL.test(activity.description))
  );
}

/** Which day numbers of the plan visit each venue (by venue id). */
export function venueDays(
  plan: Plan,
  options: TripOptions | null,
): Map<string, number[]> {
  const venues = allVenues(options);
  const days = new Map<string, number[]>();

  for (const day of plan.itinerary) {
    for (const activity of day.activities) {
      const venue = venueFor(activity, venues);

      if (!venue) continue;

      const list = days.get(venue.id) ?? [];
      if (!list.includes(day.day)) list.push(day.day);
      days.set(venue.id, list);
    }
  }

  return days;
}

/** What Voyager chose: its recommended hotel plus every venue it scheduled. */
export function voyagerPicks(
  plan: Plan,
  options: TripOptions | null,
): PlanPicks {
  if (!options) return EMPTY_PICKS;

  const used = venueDays(plan, options);
  const stayName = plan.stay?.name;
  const hotel =
    (stayName &&
      options.hotels.items.find(
        (h) => normalise(h.name) === normalise(stayName),
      )) ||
    (stayName &&
      options.hotels.items.find((h) => mentions(stayName, h.name))) ||
    undefined;

  return {
    hotelId: hotel?.id ?? null,
    restaurantIds: options.restaurants.items
      .filter((r) => used.has(r.id))
      .map((r) => r.id),
    placeIds: options.places.items
      .filter((p) => used.has(p.id))
      .map((p) => p.id),
  };
}

export const pickCount = (picks: PlanPicks) =>
  (picks.hotelId ? 1 : 0) + picks.restaurantIds.length + picks.placeIds.length;

/** True when the traveler's picks add or change something Voyager chose. */
export function differs(mine: PlanPicks, voyager: PlanPicks): boolean {
  if (mine.hotelId && mine.hotelId !== voyager.hotelId) return true;

  return (
    mine.restaurantIds.some((id) => !voyager.restaurantIds.includes(id)) ||
    mine.placeIds.some((id) => !voyager.placeIds.includes(id))
  );
}

export function togglePick(
  picks: PlanPicks,
  kind: Venue["kind"],
  id: string,
): PlanPicks {
  const flip = (ids: string[]) =>
    ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(-12);

  switch (kind) {
    case "hotel":
      return { ...picks, hotelId: picks.hotelId === id ? null : id };
    case "restaurant":
      return { ...picks, restaurantIds: flip(picks.restaurantIds) };
    case "place":
      return { ...picks, placeIds: flip(picks.placeIds) };
  }
}

export function isPicked(picks: PlanPicks, kind: Venue["kind"], id: string) {
  switch (kind) {
    case "hotel":
      return picks.hotelId === id;
    case "restaurant":
      return picks.restaurantIds.includes(id);
    case "place":
      return picks.placeIds.includes(id);
  }
}

const average = (values: (number | undefined)[]) => {
  const known = values.filter((v): v is number => typeof v === "number");

  return known.length
    ? known.reduce((sum, v) => sum + v, 0) / known.length
    : undefined;
};

/** The figures one side of the comparison is drawn from. */
export interface PlanFigures {
  hotel?: HotelOption;
  /** Nightly price x nights, when the hotel lists a price. */
  stayCost?: number;
  /** Activities and meals as estimated in the itinerary. */
  activitiesCost: number;
  restaurants: RestaurantOption[];
  places: PlaceOption[];
  avgRestaurantRating?: number;
  avgPlaceRating?: number;
  avgPriceLevel?: number;
}

export function nightsOf(form: { startDate: string; endDate: string }) {
  return Math.max(1, tripLength(form) - 1);
}

export function figures(
  picks: PlanPicks,
  options: TripOptions | null,
  nights: number,
  activitiesCost: number,
): PlanFigures {
  const hotel = options?.hotels.items.find((h) => h.id === picks.hotelId);
  const restaurants =
    options?.restaurants.items.filter((r) =>
      picks.restaurantIds.includes(r.id),
    ) ?? [];
  const places =
    options?.places.items.filter((p) => picks.placeIds.includes(p.id)) ?? [];

  return {
    hotel,
    stayCost: hotel?.nightlyPrice ? hotel.nightlyPrice * nights : undefined,
    activitiesCost,
    restaurants,
    places,
    avgRestaurantRating: average(restaurants.map((r) => r.rating)),
    avgPlaceRating: average(places.map((p) => p.rating)),
    avgPriceLevel: average(restaurants.map((r) => r.priceLevel)),
  };
}

/**
 * The traveler's side: Voyager's choices with the traveler's picks layered on
 * top (a picked hotel replaces Voyager's; picked venues are added).
 */
export function mergedPicks(mine: PlanPicks, voyager: PlanPicks): PlanPicks {
  const union = (a: string[], b: string[]) => [...new Set([...a, ...b])];

  return {
    hotelId: mine.hotelId ?? voyager.hotelId ?? null,
    restaurantIds: union(voyager.restaurantIds, mine.restaurantIds),
    placeIds: union(voyager.placeIds, mine.placeIds),
  };
}

export const located = <T extends { latitude?: number; longitude?: number }>(
  venue: T | undefined,
): venue is T & { latitude: number; longitude: number } =>
  typeof venue?.latitude === "number" && typeof venue.longitude === "number";

/**
 * A day as map points: the base hotel, then each activity at a known venue
 * in time order (numbered as on the itinerary). Repeat visits are kept once.
 */
export function dayRoute(
  day: Plan["itinerary"][number],
  venues: Venue[],
  base?: Venue,
) {
  const stops = day.activities.flatMap((activity, index) => {
    const venue = venueFor(activity, venues);

    return located(venue) && venue.kind !== "hotel"
      ? [
          {
            venue,
            order: index + 1,
            time: activity.time,
            title: activity.title,
          },
        ]
      : [];
  });

  return {
    base: located(base) ? base : undefined,
    stops: stops.filter(
      (stop, i) => stops.findIndex((s) => s.venue.id === stop.venue.id) === i,
    ),
  };
}
