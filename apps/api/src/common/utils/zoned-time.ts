/**
 * Time-zone math without a library, using the runtime's IANA data.
 *
 * Trip days are calendar dates and activity times are wall-clock times at the
 * destination ("09:00" in Kyoto), stored as if they were UTC. To know what is
 * happening *now*, or when "08:00 on day 2" really is, we need the
 * destination's zone.
 */

const MINUTE_MS = 60_000;

/** A calendar date and minutes past midnight, on someone's wall clock. */
export interface WallClock {
  /** yyyy-MM-dd */
  date: string;
  minutes: number;
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** What a clock in `timeZone` shows at the instant `at`. */
export function wallClockIn(timeZone: string, at: Date): WallClock {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(at);

  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '00';

  return {
    date: `${part('year')}-${part('month')}-${part('day')}`,
    minutes: Number(part('hour')) * 60 + Number(part('minute')),
  };
}

/** The zone's offset from UTC at `at`, in ms (Kyoto: +9h). */
function offsetAt(timeZone: string, at: Date): number {
  const wall = wallClockIn(timeZone, at);
  const wallAsUtc =
    Date.parse(`${wall.date}T00:00:00Z`) + wall.minutes * MINUTE_MS;

  return wallAsUtc - Math.floor(at.getTime() / MINUTE_MS) * MINUTE_MS;
}

/**
 * The instant a clock in `timeZone` shows `minutes` past midnight on `date`.
 * Two passes settle the offset across DST changes; a time that doesn't exist
 * (skipped by a spring-forward) lands just after the gap.
 */
export function zonedToUtc(
  date: string,
  minutes: number,
  timeZone: string,
): Date {
  const naive = Date.parse(`${date}T00:00:00Z`) + minutes * MINUTE_MS;
  const first = naive - offsetAt(timeZone, new Date(naive));

  return new Date(naive - offsetAt(timeZone, new Date(first)));
}

/** "2026-10-15" plus `days` (negative allowed). */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);

  return d.toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (both yyyy-MM-dd). */
export function daysBetween(from: string, to: string): number {
  return Math.round(
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
      (24 * 60 * MINUTE_MS),
  );
}

const pad = (n: number) => String(n).padStart(2, '0');

/** 545 -> "09:05" */
export function formatMinutes(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/**
 * A stored wall-clock time ("09:00 at the destination", saved as 09:00Z)
 * as its calendar date and minutes.
 */
export function storedWallClock(stored: Date): WallClock {
  return {
    date: stored.toISOString().slice(0, 10),
    minutes: stored.getUTCHours() * 60 + stored.getUTCMinutes(),
  };
}
