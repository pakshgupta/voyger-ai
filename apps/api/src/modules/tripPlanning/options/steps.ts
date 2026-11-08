import { checkFeasibility, nightsBetween } from './budget';
import { chosenTravel } from './getting-there';
import type {
  HotelOption,
  TravelOption,
  TripOptions,
} from './trip-options.types';

/**
 * The figures behind each step of the guided planner: for every choice,
 * what the trip comes to at the least and what's left of the budget, so
 * the traveler decides with the sums in front of them, one step at a time.
 */

interface StepRequest {
  budget?: number | null;
  startDate: string;
  endDate: string;
  travelers: number;
  stayType?: 'hotel' | 'budget' | 'none';
}

type StepOptions = Pick<TripOptions, 'hotels' | 'travel' | 'costFloor'>;

export interface TravelChoice {
  option: TravelOption;
  /** The leanest trip with this way there; null without a budget. */
  minimum: number | null;
  /** Within the budget at its leanest; null without a budget. */
  fits: boolean | null;
}

export interface TravelStep {
  type: 'travel_choice';
  headline?: string;
  budget: number | null;
  choices: TravelChoice[];
  /** Voyager's suggestion: the traveler's own way if it fits, else the pick. */
  suggestedId?: string;
  /** No way there fits: the trip isn't possible as asked. */
  impossible: boolean;
}

export function travelStep(
  request: StepRequest,
  options: StepOptions | null,
): TravelStep | null {
  const travel = options?.travel;
  if (!travel?.items.length) return null;

  const choices = travel.items.map((option): TravelChoice => {
    const check = checkFeasibility(request, options, option.id);
    return {
      option,
      minimum: check?.minimum ?? null,
      fits: check ? check.fits : null,
    };
  });
  const fitting = choices.filter((c) => c.fits !== false);
  const pick = chosenTravel(travel);
  const suggested =
    fitting.find((c) => c.option.id === pick?.id) ??
    fitting.find((c) => c.option.recommended) ??
    fitting[0];

  return {
    type: 'travel_choice',
    ...(travel.headline && { headline: travel.headline }),
    budget: request.budget ?? null,
    choices,
    ...(suggested && { suggestedId: suggested.option.id }),
    impossible: fitting.length === 0,
  };
}

export interface StayChoice {
  id: string;
  name: string;
  category?: HotelOption['category'];
  rating?: number;
  reviewCount?: number;
  photoUrl?: string;
  centreKm?: number;
  /** Per night for the group, when listed. */
  nightly?: number;
  /** For every night, when listed. */
  stay?: number;
  /** Left for meals, tickets and local travel after travel and this stay. */
  leftForDays?: number;
  /** That, per person per day. */
  perPersonPerDay?: number;
  /** Covers at least the leanest days; null when there's nothing to judge. */
  fits: boolean | null;
}

export interface StayStep {
  type: 'stay_choice';
  budget: number | null;
  nights: number;
  /** The way there already chosen, and its high fare. */
  travel?: { id: string; title: string; fareHigh: number };
  /** Budget left after travel; null without a budget. */
  afterTravel: number | null;
  choices: StayChoice[];
  /** Voyager's suggestion: the best-rated stay that leaves a sensible amount. */
  suggestedId?: string;
}

/** A stay should leave at least this share of the money after travel. */
const DAYS_SHARE = 0.4;

export function stayStep(
  request: StepRequest,
  options: StepOptions | null,
  travelId?: string | null,
): StayStep | null {
  const stayType = request.stayType ?? 'hotel';
  const hotels = options?.hotels.items ?? [];
  if (stayType === 'none' || !hotels.length) return null;

  const nights = nightsBetween(request.startDate, request.endDate);
  const days = nights + 1;
  const travel = chosenTravel(options?.travel, travelId);
  const budget = request.budget ?? null;
  const afterTravel =
    budget !== null ? Math.max(0, budget - (travel?.fareHigh ?? 0)) : null;
  const floor =
    (options?.costFloor?.dailyPerPerson ?? 0) * request.travelers * days;

  const choices = hotels.map((h): StayChoice => {
    const stay = h.nightlyPrice ? h.nightlyPrice * nights : undefined;
    const left =
      afterTravel !== null && stay !== undefined
        ? afterTravel - stay
        : undefined;

    return {
      id: h.id,
      name: h.name,
      ...(h.category && { category: h.category }),
      ...(h.rating !== undefined && { rating: h.rating }),
      ...(h.reviewCount !== undefined && { reviewCount: h.reviewCount }),
      ...(h.photoUrl && { photoUrl: h.photoUrl }),
      ...(h.centreKm !== undefined && { centreKm: h.centreKm }),
      ...(h.nightlyPrice !== undefined && { nightly: h.nightlyPrice }),
      ...(stay !== undefined && { stay }),
      ...(left !== undefined && {
        leftForDays: Math.round(left),
        perPersonPerDay: Math.max(
          0,
          Math.round(left / (request.travelers * days)),
        ),
      }),
      fits: left === undefined ? null : left >= floor,
    };
  });

  // Fitting, priced stays first (cheapest first), then the unpriced ones,
  // then those that don't fit.
  const rank = (c: StayChoice) =>
    c.fits === true ? 0 : c.fits === null ? 1 : 2;
  choices.sort(
    (a, b) =>
      rank(a) - rank(b) ||
      (a.stay ?? Infinity) - (b.stay ?? Infinity) ||
      (b.rating ?? 0) - (a.rating ?? 0),
  );

  const sensible = choices.filter(
    (c) =>
      c.fits === true &&
      (afterTravel === null ||
        (c.leftForDays ?? 0) >= afterTravel * DAYS_SHARE),
  );
  const suggested = [
    ...(sensible.length ? sensible : choices.filter((c) => c.fits !== false)),
  ].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0];

  return {
    type: 'stay_choice',
    budget,
    nights,
    ...(travel && {
      travel: { id: travel.id, title: travel.title, fareHigh: travel.fareHigh },
    }),
    afterTravel,
    choices,
    ...(suggested && { suggestedId: suggested.id }),
  };
}
