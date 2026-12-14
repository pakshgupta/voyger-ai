import { addDays, differenceInCalendarDays, parseISO } from "date-fns";
import { isAxiosError } from "axios";

import { aiLimitMessage } from "@/lib/ai-limit";

import { defaultFormValues, type PlannerFormValues } from "../schema";
import type { Plan, PlanRunSummary, StartPlanBody } from "../types";

export function toStartBody(values: PlannerFormValues): StartPlanBody {
  const budget = values.budget === "" ? undefined : Number(values.budget);

  return {
    request: {
      destination: values.destination.trim(),
      ...((values.tripName ?? "").trim() && {
        tripName: values.tripName.trim(),
      }),
      startDate: values.startDate,
      endDate: values.endDate,
      travelers: values.travelers,
      interests: values.interests,
      ...(budget !== undefined && { budget }),
      ...((values.origin ?? "").trim() && { origin: values.origin.trim() }),
      // Older saved form values may not have these.
      travelMode: values.travelMode ?? "unsure",
      stayType: values.stayType ?? "hotel",
    },
    currency: values.currency,
  };
}

/**
 * The form behind a run started elsewhere (another tab, another device), so
 * "edit details" still works after continuing it. The inverse of toStartBody.
 */
export function fromRunSummary(run: PlanRunSummary): PlannerFormValues {
  const req = run.request;

  return {
    ...defaultFormValues,
    destination: req?.destination ?? run.destination,
    tripName: req?.tripName ?? "",
    startDate: req?.startDate ?? run.startDate ?? "",
    endDate: req?.endDate ?? run.endDate ?? "",
    travelers: req?.travelers ?? defaultFormValues.travelers,
    interests: req?.interests ?? [],
    budget: req?.budget !== undefined ? String(req.budget) : "",
    origin: req?.origin ?? "",
    travelMode: req?.travelMode ?? defaultFormValues.travelMode,
    stayType: req?.stayType ?? defaultFormValues.stayType,
    currency: run.currency ?? defaultFormValues.currency,
  };
}

export function tripLength(
  values: Pick<PlannerFormValues, "startDate" | "endDate">,
) {
  return (
    differenceInCalendarDays(
      parseISO(values.endDate),
      parseISO(values.startDate),
    ) + 1
  );
}

/** Calendar date of day N of a trip that starts on `startDate` ("yyyy-MM-dd"). */
export function dayDate(startDate: string, day: number): Date {
  return addDays(parseISO(startDate), day - 1);
}

/** Total of every activity's estimated cost in a plan (unknown counts as 0). */
export function planCost(plan: Plan): number {
  return plan.itinerary
    .flatMap((day) => day.activities)
    .reduce((sum, activity) => sum + (activity.estimatedCost ?? 0), 0);
}

const LONG_HAUL = /\b(train|bus|flight|fly|drive)\b/i;
const OUT_OR_BACK = /\b(from|to|back|return)\b/i;

/**
 * What getting there and back costs: the journey legs the planner adds on the
 * first and last day (it names the origin, or reads like "Train back to…").
 */
export function journeyCost(plan: Plan, from?: string): number {
  const origin = from?.split(",")[0]?.trim().toLowerCase();
  const ends = [plan.itinerary[0], plan.itinerary.at(-1)].filter(
    (day, i, all): day is Plan["itinerary"][number] =>
      Boolean(day) && all.indexOf(day) === i,
  );

  return ends
    .flatMap((day) => day.activities)
    .filter((a) => {
      const text = `${a.title} ${a.description}`;
      return (
        (origin && origin.length > 2 && text.toLowerCase().includes(origin)) ||
        (LONG_HAUL.test(a.title) && OUT_OR_BACK.test(a.title))
      );
    })
    .reduce((sum, a) => sum + (a.estimatedCost ?? 0), 0);
}

/**
 * Roughly how many days `budget` covers, keeping the same getting-there cost
 * and the same spend per day and per night. Null when not even one day fits.
 */
export function daysThatFit(input: {
  budget: number;
  travelCost: number;
  nightly: number;
  daily: number;
}): number | null {
  const { budget, travelCost, nightly, daily } = input;
  if (nightly + daily <= 0) return null;

  // travel + nightly * (days - 1) + daily * days <= budget
  const days = Math.floor((budget - travelCost + nightly) / (nightly + daily));
  return days >= 1 ? days : null;
}

/** Same as the API (planner.prompt.ts): further than this needs a daily commute. */
export const FAR_FROM_CENTRE_KM = 12;

/** ", 25 km from the centre" for a stay out of town; nothing when close or unknown. */
export function farNote(centreKm?: number): string {
  return centreKm !== undefined && centreKm > FAR_FROM_CENTRE_KM
    ? `, ${centreKm} km from the centre`
    : "";
}

/** A round budget just above `total`: 34,316 -> 35,000; 1,234 -> 1,300. */
export function roundBudgetUp(total: number): number {
  if (total <= 0) return 0;
  const step = 10 ** Math.max(0, Math.floor(Math.log10(total)) - 1);
  return Math.ceil(total / step) * step;
}

/** A friendly line for an HTTP-style status reported by the planner run. */
export function failureMessage(statusCode: number): string {
  switch (statusCode) {
    case 503:
      return "Voyager's AI service isn't available right now. Please try again in a few minutes.";
    case 429:
      return "You've reached the planning limit for now. Please wait a minute and try again.";
    case 400:
      return "Some of those details didn't look right. Please check them and try again.";
    default:
      return "Voyager couldn't finish this plan. Please try again.";
  }
}

/** Why a request to the planner failed, in words a traveler can act on. */
export function planErrorMessage(error: unknown): string {
  const limit = aiLimitMessage(error);
  if (limit) return limit;

  if (!isAxiosError(error)) {
    return "Something went wrong while planning. Please try again.";
  }

  if (error.code === "ECONNABORTED") {
    return "Planning is taking longer than expected. Please try again in a moment.";
  }

  if (!error.response) {
    return "We couldn't reach Voyager. Check your connection and try again.";
  }

  switch (error.response.status) {
    case 404:
      return "This draft has expired. Start again and Voyager will plan it afresh.";
    case 503:
      return "Voyager's AI service isn't available right now. Please try again in a few minutes.";
    case 429:
      return "You've reached the planning limit for now. Please wait a minute and try again.";
    case 400:
      return "Some of those details didn't look right. Please check them and try again.";
    default:
      return "Voyager couldn't finish this plan. Please try again.";
  }
}
