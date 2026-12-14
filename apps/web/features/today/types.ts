import type { WeatherDay } from "@/features/planner/types";

/** Mirrors the API's `GET /today` (modules/today/today.types.ts). */

export interface TodayActivity {
  _id: string;
  title: string;
  description: string | null;
  category: string;
  /** "HH:mm" on the destination's clock. */
  start: string;
  end: string;
  isCompleted: boolean;
  /** "planned", "skipped"... */
  status: string;
  /** The traveler fixed this time. */
  pinned: boolean;
}

/** Voyager's proposal for the rest of a day; nothing changes until accepted. */
export interface RethinkProposal {
  id: string;
  summary: string;
  changes: {
    id: string;
    title: string;
    action: "keep" | "skip" | "shorten";
    duration: number | null;
    why: string;
  }[];
  additions: {
    title: string;
    description: string;
    timeOfDay: "morning" | "afternoon" | "evening" | "night";
    duration: number;
    why: string;
  }[];
}

export interface TodayDay {
  _id: string;
  /** yyyy-MM-dd */
  date: string;
  dayNumber: number;
  title: string | null;
  summary: string | null;
  /** In time order. */
  activities: TodayActivity[];
}

export type ReminderType =
  | "trip_eve"
  | "daily_brief"
  | "trip_reflection"
  | (string & {});

export interface TodayReminder {
  _id: string;
  type: ReminderType;
  event: string;
  /** ISO instant. */
  triggerAt: string;
  status: "scheduled" | "sending" | "sent" | "completed" | "cancelled";
}

export interface TodayTrip {
  state: "traveling" | "upcoming";
  /** "member": a friend's trip you joined; you can see it, not change it. */
  access?: "owner" | "member";
  /** IANA zone of the destination; null when unknown (times are then UTC). */
  timeZone: string | null;
  trip: {
    _id: string;
    title: string;
    destination: string;
    startDate: string;
    endDate: string;
    totalDays: number;
  };
  dayNumber: number | null;
  daysUntil: number;
  today: TodayDay | null;
  tomorrow: TodayDay | null;
  stay: { name: string; reason: string } | null;
  weather: WeatherDay | null;
  reminders: TodayReminder[];
}

export type TodayView = (TodayTrip | { state: "none" }) & {
  /** The date and time at the destination when the server answered. */
  local: { date: string; time: string };
};
