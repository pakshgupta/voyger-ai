import { addDays, differenceInCalendarDays, parseISO } from "date-fns";
import { isAxiosError } from "axios";

import type { PlannerFormValues } from "../schema";
import type { Plan, StartPlanBody } from "../types";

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
