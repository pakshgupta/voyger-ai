"use client";

import { useEffect, useState } from "react";

import type { TodayActivity } from "../types";

/** A calendar date and minutes past midnight on some clock. */
export interface Clock {
  /** yyyy-MM-dd */
  date: string;
  minutes: number;
}

/**
 * What a clock at the destination shows at `at`. Without a zone the server
 * worked in UTC, so we do too.
 */
export function clockIn(timeZone: string | null, at: Date): Clock {
  if (!timeZone) {
    return {
      date: at.toISOString().slice(0, 10),
      minutes: at.getUTCHours() * 60 + at.getUTCMinutes(),
    };
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);

  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "00";

  return {
    date: `${part("year")}-${part("month")}-${part("day")}`,
    minutes: Number(part("hour")) * 60 + Number(part("minute")),
  };
}

/** "09:30" -> 570 */
export const toMinutes = (hhmm: string) => {
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

const pad = (n: number) => String(n).padStart(2, "0");

export const formatClock = (minutes: number) =>
  `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

/** "in 45 min", "in 2 h 10 min" */
export function untilLabel(minutes: number): string {
  if (minutes < 1) return "now";
  if (minutes < 60) return `in ${minutes} min`;

  const h = Math.floor(minutes / 60);
  const m = minutes % 60;

  return m ? `in ${h} h ${m} min` : `in ${h} h`;
}

export type ActivityPhase =
  | "done"
  | "skipped"
  | "past"
  | "now"
  | "next"
  | "later";

/**
 * Where each of today's plans stands at `nowMinutes`. Ticked-off plans are
 * done whatever the time; the first plan still ahead is "next".
 */
export function phases(
  activities: TodayActivity[],
  nowMinutes: number,
): Map<string, ActivityPhase> {
  const result = new Map<string, ActivityPhase>();
  let nextFound = false;

  for (const activity of activities) {
    const start = toMinutes(activity.start);
    const end = Math.max(toMinutes(activity.end), start + 1);

    let phase: ActivityPhase;

    if (activity.isCompleted) phase = "done";
    else if (activity.status === "skipped" || activity.status === "cancelled")
      phase = "skipped";
    else if (end <= nowMinutes) phase = "past";
    else if (start <= nowMinutes) phase = "now";
    else if (!nextFound) phase = "next";
    else phase = "later";

    if (phase === "next") nextFound = true;
    result.set(activity._id, phase);
  }

  return result;
}

/** The current time, refreshed every `everyMs` (and when the tab returns). */
export function useNow(everyMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = window.setInterval(tick, everyMs);
    document.addEventListener("visibilitychange", tick);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [everyMs]);

  return now;
}
