import {
  differenceInCalendarDays,
  format,
  isSameDay,
  isSameYear,
  startOfDay,
} from "date-fns";

import { calendarDate } from "@/lib/dates";

import type { TripDisplayStatus, TripSummary } from "../types";

/** Trips that can still be "next up": not finished, cancelled or archived. */
const ACTIVE = new Set(["draft", "confirmed", "upcoming", "ongoing"]);

/**
 * Status to show a traveler. The stored status can lag behind the calendar (a
 * "confirmed" trip is still confirmed on the day it starts), so dates win for
 * "traveling".
 */
export function displayStatus(
  trip: TripSummary,
  now: Date = new Date(),
): TripDisplayStatus {
  switch (trip.status) {
    case "cancelled":
      return "cancelled";
    case "completed":
    case "archived":
      return "completed";
    case "ongoing":
      return "traveling";
    default:
      if (isHappeningNow(trip, now)) return "traveling";
      // Dates win here too: a draft whose dates are over isn't "planning".
      if (calendarDate(trip.endDate) < startOfDay(now)) return "past";
      return trip.status === "draft" ? "planning" : "upcoming";
  }
}

export function isHappeningNow(trip: TripSummary, now: Date = new Date()) {
  const today = startOfDay(now);

  return (
    differenceInCalendarDays(today, calendarDate(trip.startDate)) >= 0 &&
    differenceInCalendarDays(calendarDate(trip.endDate), today) >= 0
  );
}

/**
 * The trip to feature: one in progress, otherwise the soonest upcoming one.
 * Past trips that were never completed are ignored, not resurrected.
 */
export function selectNextTrip(
  trips: TripSummary[],
  now: Date = new Date(),
): TripSummary | null {
  const candidates = trips.filter((trip) => ACTIVE.has(trip.status));

  const inProgress = candidates
    .filter((trip) => isHappeningNow(trip, now))
    .sort((a, b) => +new Date(a.endDate) - +new Date(b.endDate));

  if (inProgress[0]) return inProgress[0];

  const today = startOfDay(now);

  return (
    candidates
      .filter((trip) => differenceInCalendarDays(calendarDate(trip.startDate), today) > 0)
      .sort((a, b) => +new Date(a.startDate) - +new Date(b.startDate))[0] ??
    null
  );
}

export type Countdown =
  | { kind: "ongoing"; day: number; ofDays: number }
  | { kind: "today" }
  | { kind: "future"; days: number };

export function getCountdown(
  trip: TripSummary,
  now: Date = new Date(),
): Countdown {
  const today = startOfDay(now);
  const toStart = differenceInCalendarDays(
    calendarDate(trip.startDate),
    today,
  );

  if (toStart > 0) return { kind: "future", days: toStart };

  if (isHappeningNow(trip, now)) {
    const day =
      differenceInCalendarDays(today, calendarDate(trip.startDate)) + 1;
    const ofDays =
      differenceInCalendarDays(
        calendarDate(trip.endDate),
        calendarDate(trip.startDate),
      ) + 1;

    return day === 1 ? { kind: "today" } : { kind: "ongoing", day, ofDays };
  }

  return { kind: "today" };
}

/** "12 – 21 Aug 2026", "30 Dec 2026 – 4 Jan 2027", or "12 Aug 2026". */
export function formatDateRange(startIso: string, endIso: string): string {
  const start = calendarDate(startIso);
  const end = calendarDate(endIso);

  if (isSameDay(start, end)) return format(start, "d MMM yyyy");

  if (isSameYear(start, end)) {
    return start.getMonth() === end.getMonth()
      ? `${format(start, "d")} – ${format(end, "d MMM yyyy")}`
      : `${format(start, "d MMM")} – ${format(end, "d MMM yyyy")}`;
  }

  return `${format(start, "d MMM yyyy")} – ${format(end, "d MMM yyyy")}`;
}

export function greetingFor(now: Date = new Date()): string {
  const hour = now.getHours();

  if (hour < 5) return "Still up?";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";

  return "Good evening";
}

export function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}

/** Stable pick of a postcard gradient so a trip always keeps its look. */
export function postcardIndex(id: string, size: number): number {
  let hash = 0;

  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }

  return Math.abs(hash) % size;
}
