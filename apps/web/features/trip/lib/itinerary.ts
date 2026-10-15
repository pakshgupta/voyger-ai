import { isSameDay } from "date-fns";

import { calendarDate } from "@/lib/dates";

import type {
  ActivityCategory,
  Itinerary,
  ItineraryActivity,
  ItineraryDay,
} from "../types";

export interface FlatDay extends ItineraryDay {
  stayTitle: string;
}

/** Every day of the trip in date order, tagged with the stay it belongs to. */
export function flattenDays(itinerary: Itinerary): FlatDay[] {
  return itinerary.stays
    .flatMap((stay) =>
      stay.days.map((day) => ({ ...day, stayTitle: stay.title })),
    )
    .sort(
      (a, b) =>
        +new Date(a.date) - +new Date(b.date) || a.dayNumber - b.dayNumber,
    );
}

/** The day to open on: today's if the trip is under way, else the first. */
export function defaultDayId(days: FlatDay[], now = new Date()): string | null {
  const today = days.find((d) => isSameDay(calendarDate(d.date), now));

  return (today ?? days[0])?._id ?? null;
}

export function isToday(day: ItineraryDay, now = new Date()) {
  return isSameDay(calendarDate(day.date), now);
}

/** 45 -> "45 min", 60 -> "1 h", 90 -> "1 h 30 min". */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;

  const h = Math.floor(minutes / 60);
  const m = minutes % 60;

  return m ? `${h} h ${m} min` : `${h} h`;
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    // Unknown currency code from the API: fall back to a plain number.
    return `${amount} ${currency}`;
  }
}

/** Estimated cost per currency across the given activities (zeros skipped). */
/**
 * " ≈ ¥35,600" for an amount in the trip currency, in the destination's
 * currency; empty when there's no local currency to show.
 */
export function inLocal(
  amount: number,
  local: { currency: string; rate: number } | undefined,
): string {
  // A rough conversion: whole units only.
  return local
    ? ` ≈ ${formatMoney(Math.round(amount * local.rate), local.currency)}`
    : "";
}

export function totalCosts(activities: ItineraryActivity[]) {
  const totals = new Map<string, number>();

  for (const { estimatedCost } of activities) {
    if (estimatedCost.amount > 0) {
      totals.set(
        estimatedCost.currency,
        (totals.get(estimatedCost.currency) ?? 0) + estimatedCost.amount,
      );
    }
  }

  return [...totals].map(([currency, amount]) => ({ currency, amount }));
}

export const CATEGORY: Record<
  ActivityCategory,
  {
    label: string;
    badge: "accent" | "info" | "fresh" | "gold" | "secondary";
    dot: string;
  }
> = {
  food: { label: "Food", badge: "accent", dot: "bg-sunset-500" },
  culture: { label: "Culture", badge: "info", dot: "bg-ocean-500" },
  nature: { label: "Nature", badge: "fresh", dot: "bg-lagoon-500" },
  adventure: { label: "Adventure", badge: "gold", dot: "bg-gold" },
  shopping: { label: "Shopping", badge: "gold", dot: "bg-gold" },
  transport: { label: "Transport", badge: "secondary", dot: "bg-ink-mute" },
  relaxation: { label: "Relaxation", badge: "fresh", dot: "bg-lagoon-500" },
  nightlife: { label: "Nightlife", badge: "info", dot: "bg-ocean-500" },
  accommodation: {
    label: "Stay",
    badge: "secondary",
    dot: "bg-ink-mute",
  },
  other: { label: "Activity", badge: "secondary", dot: "bg-ink-mute" },
};

export interface NoteSection {
  title: string;
  items: string[];
}

/**
 * Planner notes are saved as "Travel tips:\n- a\n- b\n\nPacking highlights:\n- c".
 * Returns sections for that shape, or null if the text was edited into
 * something else (callers then show it as plain text).
 */
export function parsePlanningNotes(notes: string | null): NoteSection[] | null {
  if (!notes?.trim()) return [];

  const sections: NoteSection[] = [];

  for (const block of notes.trim().split(/\n{2,}/)) {
    const [heading, ...lines] = block.split("\n");
    const items = lines.map((l) => /^-\s+(.*)$/.exec(l.trim())?.[1]);

    if (!heading?.endsWith(":") || items.some((i) => !i)) return null;

    sections.push({
      title: heading.slice(0, -1),
      items: items as string[],
    });
  }

  return sections;
}
