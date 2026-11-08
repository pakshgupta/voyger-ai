import type {
  HotelOption,
  TravelOption,
  TripOptions,
} from './trip-options.types';
import { chosenTravel } from './getting-there';

/**
 * Budgets are for the whole trip and the whole group, in the trip currency,
 * and include getting there and back and the stay. The budget is the most
 * the traveler will spend, never a target to overshoot: a plan must come in
 * under it, and a trip that can't is said to be impossible, with the reasons,
 * instead of being squeezed into a plan that only looks like it fits.
 *
 * Hotel prices are per night for the party (as listed for the dates, adults
 * and rooms requested), converted to the trip currency.
 */

/** A stay should leave at least half the budget for everything else. */
export const STAY_SHARE = 0.5;

/** The budget is a ceiling: no overshoot is allowed. */
export const BUDGET_TOLERANCE = 1;

/** Plans aim this far under the ceiling, so estimates that run high still fit. */
export const BUDGET_TARGET = 0.92;

/**
 * The least a day costs per person for meals and getting around, in INR.
 * Street food, local buses and free sights in India; the cheapest realistic
 * day elsewhere. Used only to judge whether a trip can work at all.
 */
export const MIN_DAILY_INR = { domestic: 700, abroad: 2500 } as const;

export interface PricedHotel {
  name: string;
  rating?: number;
  nightly: number;
  /** Nightly price x nights. */
  stay: number;
  /** The stay leaves enough of the budget for the rest of the trip. */
  fits: boolean;
  /** Straight-line km from the destination's centre, when known. */
  centreKm?: number;
}

export interface BudgetGuide {
  budget: number;
  nights: number;
  days: number;
  /** Hotels with a known price, fitting ones first, then by price. */
  hotels: PricedHotel[];
  /** The most a stay should cost (STAY_SHARE of the budget). */
  stayLimit: number;
  /** About what's left per day for food and activities, after a fitting stay. */
  dailySpend: number;
  /** Even the cheapest listed stay takes more than the stay share. */
  tight: boolean;
  cheapest?: PricedHotel;
}

export function nightsBetween(startDate: string, endDate: string) {
  const days =
    Math.round(
      (Date.parse(`${endDate}T00:00:00Z`) -
        Date.parse(`${startDate}T00:00:00Z`)) /
        86_400_000,
    ) + 1;

  return Math.max(1, days - 1);
}

export function guideBudget(input: {
  budget: number;
  startDate: string;
  endDate: string;
  hotels: HotelOption[];
}): BudgetGuide {
  const nights = nightsBetween(input.startDate, input.endDate);
  const days = nights + 1;
  const stayLimit = Math.round(input.budget * STAY_SHARE);

  const hotels = input.hotels
    .filter((h) => typeof h.nightlyPrice === 'number' && h.nightlyPrice > 0)
    .map((h) => {
      const stay = h.nightlyPrice! * nights;
      return {
        name: h.name,
        rating: h.rating,
        nightly: h.nightlyPrice!,
        stay,
        fits: stay <= stayLimit,
        ...(h.centreKm !== undefined && { centreKm: h.centreKm }),
      };
    })
    .sort((a, b) => Number(b.fits) - Number(a.fits) || a.stay - b.stay);

  const cheapest = [...hotels].sort((a, b) => a.stay - b.stay)[0];
  const fitting = hotels.filter((h) => h.fits);
  // Plan the rest around the dearest stay that still fits: the traveler can
  // only save from there.
  const plannedStay = fitting.length
    ? Math.max(...fitting.map((h) => h.stay))
    : (cheapest?.stay ?? 0);

  return {
    budget: input.budget,
    nights,
    days,
    hotels,
    stayLimit,
    dailySpend: Math.max(0, Math.round((input.budget - plannedStay) / days)),
    tight: Boolean(cheapest) && !fitting.length,
    cheapest,
  };
}

/** The listed stay cost of the hotel a plan recommends, if it has a price. */
export function stayCostFor(
  stayName: string | undefined | null,
  guide: Pick<BudgetGuide, 'hotels'>,
): number | undefined {
  if (!stayName) return undefined;
  const wanted = stayName.trim().toLowerCase();

  return guide.hotels.find(
    (h) =>
      h.name.toLowerCase() === wanted ||
      wanted.includes(h.name.toLowerCase()) ||
      h.name.toLowerCase().includes(wanted),
  )?.stay;
}

/** One line of what a trip costs at the least. */
export interface CostLine {
  kind: 'travel' | 'stay' | 'daily';
  label: string;
  amount: number;
  /** "Train to Dehradun, estimated" / "3 nights at Hotel X" */
  detail: string;
}

/** A change that would make the trip fit, for the traveler to choose. */
export type FeasibilityFix =
  | { kind: 'travel'; travelId: string; title: string; minimum: number }
  | { kind: 'raise_budget'; budget: number }
  | { kind: 'shorter'; days: number; minimum: number }
  | { kind: 'budget_stay' };

/**
 * Whether the budget can cover the trip at all: travel there and back (high
 * estimate), the cheapest stay for the nights, and the leanest realistic
 * spending per day. When it can't, `reasons` say why in plain words and
 * `fixes` say what would work.
 */
export interface Feasibility {
  budget: number;
  nights: number;
  days: number;
  travelers: number;
  /** The travel option this was judged with. */
  travelId?: string;
  lines: CostLine[];
  minimum: number;
  fits: boolean;
  /** How far the minimum is over the budget (0 when it fits). */
  shortBy: number;
  reasons: string[];
  fixes: FeasibilityFix[];
}

const money = (n: number) => Math.round(n).toLocaleString('en-IN');

/** A round, honest figure to suggest: up to the next 500 or 1,000. */
const roundUp = (n: number) =>
  n < 20_000 ? Math.ceil(n / 500) * 500 : Math.ceil(n / 1000) * 1000;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** The stays a traveler would actually book for their stay type. */
function staysFor(
  stayType: 'hotel' | 'budget' | 'none',
  hotels: HotelOption[],
): HotelOption[] {
  if (stayType === 'none') return [];
  // A budget-stay search lists hotels too; judge by hostels and guest houses.
  return stayType === 'budget'
    ? hotels.filter((h) => h.category && h.category !== 'hotel')
    : hotels;
}

function minimumFor(input: {
  nights: number;
  days: number;
  travelers: number;
  travel?: TravelOption;
  cheapestStay?: { name: string; nightly: number };
  dailyPerPerson: number;
}): { lines: CostLine[]; total: number } {
  const lines: CostLine[] = [];

  if (input.travel) {
    lines.push({
      kind: 'travel',
      label: 'Getting there and back',
      amount: input.travel.fareHigh,
      detail: `${input.travel.title} (Voyager's high estimate for the group)`,
    });
  }
  if (input.cheapestStay) {
    lines.push({
      kind: 'stay',
      label: 'Cheapest stay',
      amount: input.cheapestStay.nightly * input.nights,
      detail: `${plural(input.nights, 'night')} at ${input.cheapestStay.name}`,
    });
  }
  if (input.dailyPerPerson > 0) {
    lines.push({
      kind: 'daily',
      label: 'Meals and local travel',
      amount: input.dailyPerPerson * input.travelers * input.days,
      detail: `At least ${money(input.dailyPerPerson)} a person a day, for ${plural(input.days, 'day')}`,
    });
  }

  return { lines, total: lines.reduce((sum, l) => sum + l.amount, 0) };
}

/**
 * Null without a budget. Otherwise the least the trip can cost, and whether
 * the budget covers it.
 */
export function checkFeasibility(
  request: {
    budget?: number | null;
    startDate: string;
    endDate: string;
    travelers: number;
    stayType?: 'hotel' | 'budget' | 'none';
  },
  options: Pick<TripOptions, 'hotels' | 'travel' | 'costFloor'> | null,
  travelId?: string | null,
): Feasibility | null {
  const budget = request.budget;
  if (!budget || budget <= 0) return null;

  const stayType = request.stayType ?? 'hotel';
  const nights = nightsBetween(request.startDate, request.endDate);
  const days = nights + 1;
  const dailyPerPerson = options?.costFloor?.dailyPerPerson ?? 0;
  const stays = staysFor(stayType, options?.hotels.items ?? []);
  const cheapest = guideBudget({
    budget,
    startDate: request.startDate,
    endDate: request.endDate,
    hotels: stays,
  }).cheapest;
  const cheapestStay = cheapest && {
    name: cheapest.name,
    nightly: cheapest.nightly,
  };
  const travel = chosenTravel(options?.travel, travelId);

  const base = { nights, days, travelers: request.travelers, dailyPerPerson };
  const { lines, total } = minimumFor({ ...base, travel, cheapestStay });
  const fits = total <= budget;
  const shortBy = fits ? 0 : Math.round(total - budget);

  const reasons: string[] = [];
  const fixes: FeasibilityFix[] = [];

  if (!fits) {
    reasons.push(
      `Even the leanest version of this trip costs about ${money(total)}, which is ${money(shortBy)} more than your budget of ${money(budget)}.`,
    );
    const travelLine = lines.find((l) => l.kind === 'travel');
    if (travel && travelLine && travelLine.amount >= budget * 0.4) {
      reasons.push(
        `Getting there and back alone could cost up to ${money(travelLine.amount)} (${travel.title}).`,
      );
    }
    const stayLine = lines.find((l) => l.kind === 'stay');
    if (stayLine && stayLine.amount >= budget * 0.4) {
      reasons.push(
        `The cheapest ${stayType === 'budget' ? 'budget stay' : 'hotel'} we found costs ${money(stayLine.amount)} for ${plural(nights, 'night')}.`,
      );
    }

    // Cheaper ways there that make it fit.
    for (const other of options?.travel?.items ?? []) {
      if (other.id === travel?.id) continue;
      const alt = minimumFor({ ...base, travel: other, cheapestStay }).total;
      if (alt <= budget) {
        fixes.push({
          kind: 'travel',
          travelId: other.id,
          title: other.title,
          minimum: Math.round(alt),
        });
      }
    }

    // Fewer days, same everything else.
    for (let shorter = days - 1; shorter >= 2; shorter--) {
      const alt = minimumFor({
        ...base,
        nights: shorter - 1,
        days: shorter,
        travel,
        cheapestStay,
      }).total;
      if (alt <= budget) {
        fixes.push({
          kind: 'shorter',
          days: shorter,
          minimum: Math.round(alt),
        });
        break;
      }
    }

    if (stayType === 'hotel') fixes.push({ kind: 'budget_stay' });
    fixes.push({ kind: 'raise_budget', budget: roundUp(total) });
  }

  return {
    budget,
    nights,
    days,
    travelers: request.travelers,
    ...(travel && { travelId: travel.id }),
    lines: lines.map((l) => ({ ...l, amount: Math.round(l.amount) })),
    minimum: Math.round(total),
    fits,
    shortBy,
    reasons,
    fixes,
  };
}

/**
 * What's left for the stay and the days once travel is paid for, at the
 * high estimate. The plan is built inside this.
 */
export function budgetAfterTravel(
  budget: number,
  options: Pick<TripOptions, 'travel'> | null,
  travelId?: string | null,
): { remaining: number; travel?: TravelOption } {
  const travel = chosenTravel(options?.travel, travelId);

  return {
    remaining: Math.max(0, budget - (travel?.fareHigh ?? 0)),
    ...(travel && { travel }),
  };
}
