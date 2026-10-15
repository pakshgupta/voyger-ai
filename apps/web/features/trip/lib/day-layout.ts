import { wallClock } from "@/lib/dates";

import type { ItineraryActivity, TimeOfDay } from "../types";

/**
 * The same rules the API uses to turn a day's order into times (see the
 * API's tripPlanning/day-layout.ts), so edits show at once. The server's
 * answer replaces this when it arrives.
 */

export const SLOTS: {
  id: TimeOfDay;
  label: string;
  start: number;
  hint: string;
}[] = [
  { id: "morning", label: "Morning", start: 9 * 60, hint: "from 9:00" },
  { id: "afternoon", label: "Afternoon", start: 13 * 60, hint: "from 13:00" },
  { id: "evening", label: "Evening", start: 18 * 60, hint: "from 18:00" },
  { id: "night", label: "Night", start: 21 * 60, hint: "from 21:00" },
];

const SLOT_START = Object.fromEntries(SLOTS.map((s) => [s.id, s.start])) as Record<
  TimeOfDay,
  number
>;

export const TRAVEL_BUFFER = 15;
const LAST_MINUTE = 24 * 60 - 1;

export function slotOf(minutes: number): TimeOfDay {
  if (minutes < 12 * 60) return "morning";
  if (minutes < 17 * 60) return "afternoon";
  if (minutes < 21 * 60) return "evening";
  return "night";
}

export const toMinutes = (hhmm: string) => {
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

const pad = (n: number) => String(n).padStart(2, "0");

export const formatClock = (minutes: number) =>
  `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`;

const INACTIVE = new Set(["skipped", "cancelled"]);

/** One plan as the editor works with it. */
export interface PlanItem {
  id: string;
  title: string;
  timeOfDay: TimeOfDay;
  /** Minutes past midnight when pinned, else null. */
  pinnedAt: number | null;
  duration: number;
  anchor: number | null;
  active: boolean;
  start: number;
  end: number;
  clashesWith: string | null;
  activity: ItineraryActivity;
}

export function toItem(activity: ItineraryActivity): PlanItem {
  const start = toMinutes(wallClock(activity.startTime));
  const duration = activity.estimatedDuration || 60;

  return {
    id: activity._id,
    title: activity.title,
    timeOfDay: activity.timeOfDay ?? slotOf(start),
    pinnedAt: activity.isFlexible === false ? start : null,
    duration,
    anchor: start,
    active: !INACTIVE.has(activity.status),
    start,
    end: start + duration,
    clashesWith: null,
    activity,
  };
}

/** Drops anchors in parts of the day whose order changed. */
export function releaseReordered(
  before: { id: string; timeOfDay: TimeOfDay }[],
  after: PlanItem[],
): PlanItem[] {
  const sequence = (list: { id: string; timeOfDay: TimeOfDay }[], slot: TimeOfDay) =>
    list
      .filter((i) => i.timeOfDay === slot)
      .map((i) => i.id)
      .join();

  const changed = new Set(
    SLOTS.map((s) => s.id).filter(
      (slot) => sequence(before, slot) !== sequence(after, slot),
    ),
  );

  return after.map((item) =>
    changed.has(item.timeOfDay) ? { ...item, anchor: null } : item,
  );
}

/** Works out times for a day in the order given and flags overlaps. */
export function reflow(items: PlanItem[], notBefore = 0): PlanItem[] {
  let cursor = 0;

  const placed = items.map((item) => {
    if (!item.active) return { ...item, clashesWith: null };

    const start =
      item.pinnedAt ??
      Math.min(
        Math.max(cursor, item.anchor ?? SLOT_START[item.timeOfDay], notBefore),
        LAST_MINUTE,
      );
    const end = start + item.duration;
    cursor = Math.max(cursor, end + TRAVEL_BUFFER);

    return {
      ...item,
      start,
      end,
      timeOfDay: item.pinnedAt === null ? item.timeOfDay : slotOf(start),
      clashesWith: null as string | null,
    };
  });

  const byTime = placed
    .filter((p) => p.active)
    .sort((a, b) => a.start - b.start || a.end - b.end);

  for (let i = 1; i < byTime.length; i++) {
    if (byTime[i - 1]!.end > byTime[i]!.start) {
      byTime[i]!.clashesWith = byTime[i - 1]!.id;
    }
  }

  return placed;
}

/** A day's plans in their saved order, laid out. */
export function dayItems(activities: ItineraryActivity[]): PlanItem[] {
  return reflow(
    [...activities].sort((a, b) => a.sortOrder - b.sortOrder).map(toItem),
  );
}

/** Groups a day's items by part of the day, keeping their order. */
export function bySlot(items: PlanItem[]): Record<TimeOfDay, PlanItem[]> {
  const groups: Record<TimeOfDay, PlanItem[]> = {
    morning: [],
    afternoon: [],
    evening: [],
    night: [],
  };

  for (const item of items) groups[item.timeOfDay].push(item);

  return groups;
}

/** The body the API's layout endpoint takes. */
export function layoutBody(items: PlanItem[], notBefore?: number) {
  return {
    items: items.map((i) => ({
      id: i.id,
      timeOfDay: i.timeOfDay,
      pinnedAt: i.pinnedAt === null ? null : formatClock(i.pinnedAt),
      duration: i.duration,
    })),
    ...(notBefore !== undefined && { notBefore: formatClock(notBefore) }),
  };
}

/** "1 h 30", "45 min" */
export function durationLabel(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m}` : `${h} h`;
}
