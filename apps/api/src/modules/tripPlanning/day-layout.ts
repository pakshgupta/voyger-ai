import { TimeOfDay } from '../../models/activity/activity.enums';

/**
 * How a day's plans turn into times.
 *
 * Voyager suggests an order and a part of the day; it doesn't hand out a
 * timetable. A traveler can pin a plan to an exact time (a booking, a tour);
 * everything else is loose and flows around the pins. A loose plan keeps the
 * time it has (its anchor) unless the plan before it now runs later, in which
 * case it starts when that one ends, plus a little time to get there. When
 * the traveler reorders a part of the day, its anchors are dropped and its
 * plans pack from the start of that part of the day. So an edit only moves
 * what it has to.
 *
 * Times are minutes past midnight on the destination's clock.
 */

/** The earliest a loose plan in each part of the day starts. */
export const SLOT_START: Record<TimeOfDay, number> = {
  [TimeOfDay.MORNING]: 9 * 60,
  [TimeOfDay.AFTERNOON]: 13 * 60,
  [TimeOfDay.EVENING]: 18 * 60,
  [TimeOfDay.NIGHT]: 21 * 60,
};

export const SLOT_ORDER: TimeOfDay[] = [
  TimeOfDay.MORNING,
  TimeOfDay.AFTERNOON,
  TimeOfDay.EVENING,
  TimeOfDay.NIGHT,
];

/** Time to get from one plan to the next. */
export const TRAVEL_BUFFER = 15;

export const MIN_DURATION = 15;
export const MAX_DURATION = 12 * 60;
export const LAST_MINUTE = 24 * 60 - 1;

/** The part of the day a time falls in. */
export function slotOf(minutes: number): TimeOfDay {
  if (minutes < 12 * 60) return TimeOfDay.MORNING;
  if (minutes < 17 * 60) return TimeOfDay.AFTERNOON;
  if (minutes < 21 * 60) return TimeOfDay.EVENING;
  return TimeOfDay.NIGHT;
}

export interface LayoutItem {
  id: string;
  timeOfDay: TimeOfDay;
  /** Minutes past midnight when pinned; null when loose. */
  pinnedAt: number | null;
  /** Minutes. */
  duration: number;
  /**
   * Earliest start for a loose plan: its current time, or null to start from
   * the beginning of its part of the day.
   */
  anchor: number | null;
  /** Skipped or cancelled plans keep their place but take no time. */
  active: boolean;
  /** Current start, kept as-is for inactive plans. */
  start: number;
}

export interface PlacedItem {
  id: string;
  start: number;
  end: number;
  timeOfDay: TimeOfDay;
  /** The plan this one runs into, if any. */
  clashesWith: string | null;
}

/**
 * Lays out a day in the order given. `notBefore` (e.g. "now", when running
 * late) holds loose plans back without moving pinned ones.
 */
export function reflowDay(items: LayoutItem[], notBefore = 0): PlacedItem[] {
  let cursor = 0;

  const placed = items.map((item): PlacedItem => {
    if (!item.active) {
      return {
        id: item.id,
        start: item.start,
        end: item.start + item.duration,
        timeOfDay: item.timeOfDay,
        clashesWith: null,
      };
    }

    const start =
      item.pinnedAt ??
      Math.min(
        Math.max(cursor, item.anchor ?? SLOT_START[item.timeOfDay], notBefore),
        LAST_MINUTE,
      );
    const end = start + item.duration;

    // Pinned plans don't push loose ones earlier, only later.
    cursor = Math.max(cursor, end + TRAVEL_BUFFER);

    return {
      id: item.id,
      start,
      end,
      // A pinned time decides its part of the day.
      timeOfDay: item.pinnedAt === null ? item.timeOfDay : slotOf(start),
      clashesWith: null,
    };
  });

  // Flag overlaps in time order (a loose plan running into a pinned one, or
  // two pins that overlap).
  const active = new Set(items.filter((i) => i.active).map((i) => i.id));
  const byTime = placed
    .filter((p) => active.has(p.id))
    .sort((a, b) => a.start - b.start || a.end - b.end);

  for (let i = 1; i < byTime.length; i++) {
    if (byTime[i - 1].end > byTime[i].start) {
      byTime[i].clashesWith = byTime[i - 1].id;
    }
  }

  return placed;
}

/**
 * Drops the anchors of every part of the day whose order the traveler
 * changed (including plans moved in or out), so those parts pack from their
 * start. `before` is the day's plan ids in their previous order with their
 * previous parts of the day.
 */
export function releaseReordered(
  before: { id: string; timeOfDay: TimeOfDay }[],
  after: LayoutItem[],
): LayoutItem[] {
  const sequence = (
    list: { id: string; timeOfDay: TimeOfDay }[],
    slot: TimeOfDay,
  ) =>
    list
      .filter((i) => i.timeOfDay === slot)
      .map((i) => i.id)
      .join();

  const changed = new Set(
    SLOT_ORDER.filter(
      (slot) => sequence(before, slot) !== sequence(after, slot),
    ),
  );

  return after.map((item) =>
    changed.has(item.timeOfDay) ? { ...item, anchor: null } : item,
  );
}
