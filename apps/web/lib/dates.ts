/**
 * Trip, stay and day dates are *calendar dates* the API stores as UTC
 * midnight ("2027-03-10T00:00:00Z"). Formatting them in the viewer's local
 * zone shows the previous day anywhere west of UTC, so read the UTC calendar
 * day and rebuild it as a local date before doing any date math or display.
 */
export function calendarDate(iso: string): Date {
  const d = new Date(iso);

  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Activity times are wall-clock times at the destination ("10:00"), stored
 * as if they were UTC. Show them as planned, whatever zone the viewer is in.
 */
export function wallClock(iso: string): string {
  const d = new Date(iso);

  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
