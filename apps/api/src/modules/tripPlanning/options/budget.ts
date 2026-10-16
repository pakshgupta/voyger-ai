import type { HotelOption } from './trip-options.types';

/**
 * Budgets are for the whole trip and the whole group, in the trip currency,
 * and include the stay. A plan that fits the activities into the budget but
 * books a hotel costing the same again doesn't fit.
 *
 * Hotel prices are per night for the party (as listed for the dates, adults
 * and rooms requested), converted to the trip currency.
 */

/** A stay should leave at least half the budget for everything else. */
export const STAY_SHARE = 0.5;

/** Allowed overshoot before a plan counts as over budget. */
export const BUDGET_TOLERANCE = 1.1;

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

/**
 * A cheapest stay above this share of the budget leaves too little for
 * getting there, meals and activities: no plan can fit, so ask first.
 */
export const UNWORKABLE_STAY_SHARE = 0.8;

/** Why a budget can't cover the trip, shown before any plan is drafted. */
export interface BudgetWarning {
  budget: number;
  nights: number;
  days: number;
  stayType: 'hotel' | 'budget';
  /** The cheapest stay with a listed price. */
  cheapest: { name: string; nightly: number; stay: number; centreKm?: number };
}

/**
 * Null when the budget could work, or when there's nothing to judge it by
 * (no budget, no stay needed, or no listed prices).
 */
export function budgetWarning(
  request: {
    budget?: number | null;
    startDate: string;
    endDate: string;
    stayType?: 'hotel' | 'budget' | 'none';
  },
  hotels: HotelOption[],
): BudgetWarning | null {
  const stayType = request.stayType ?? 'hotel';
  if (!request.budget || stayType === 'none') return null;

  // A budget-stay search lists hotels too, but those aren't what the traveler
  // will book: judge only by hostels and guest houses. They rarely list a
  // price, and then there's nothing to judge by, so don't stop the plan.
  const candidates =
    stayType === 'budget'
      ? hotels.filter((h) => h.category && h.category !== 'hotel')
      : hotels;

  const guide = guideBudget({
    budget: request.budget,
    startDate: request.startDate,
    endDate: request.endDate,
    hotels: candidates,
  });
  const cheapest = guide.cheapest;

  if (!cheapest || cheapest.stay <= request.budget * UNWORKABLE_STAY_SHARE) {
    return null;
  }

  return {
    budget: request.budget,
    nights: guide.nights,
    days: guide.days,
    stayType,
    cheapest: {
      name: cheapest.name,
      nightly: cheapest.nightly,
      stay: cheapest.stay,
      ...(cheapest.centreKm !== undefined && { centreKm: cheapest.centreKm }),
    },
  };
}
