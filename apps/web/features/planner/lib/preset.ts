import { addDays, format, nextFriday } from "date-fns";

import { MAX_TRAVELERS, MAX_TRIP_DAYS, type PlannerFormValues } from "../schema";

/** Reads only what the query can safely say; anything odd is ignored. */
const text = (q: URLSearchParams, key: string) =>
  q.get(key)?.trim().slice(0, 120) || undefined;

const int = (q: URLSearchParams, key: string, min: number, max: number) => {
  const n = Number(q.get(key));
  return Number.isInteger(n) && n >= min && n <= max ? n : undefined;
};

/**
 * Form values from links like /plan?destination=Goa&origin=Mumbai&budget=25000
 * &days=4&travelers=2. A length in days becomes dates starting the first
 * Friday at least a week out; the traveler sees and can change them.
 */
export function presetFromQuery(
  q: URLSearchParams,
  today = new Date(),
): Partial<PlannerFormValues> | null {
  const destination = text(q, "destination");
  const origin = text(q, "origin");
  const budget = int(q, "budget", 1, 100_000_000);
  const days = int(q, "days", 1, MAX_TRIP_DAYS);
  const travelers = int(q, "travelers", 1, MAX_TRAVELERS);

  const preset: Partial<PlannerFormValues> = {
    ...(destination && { destination }),
    ...(origin && { origin }),
    ...(budget && { budget: String(budget) }),
    ...(travelers && { travelers }),
  };

  if (days) {
    const start = nextFriday(addDays(today, 6));
    preset.startDate = format(start, "yyyy-MM-dd");
    preset.endDate = format(addDays(start, days - 1), "yyyy-MM-dd");
  }

  return Object.keys(preset).length ? preset : null;
}
