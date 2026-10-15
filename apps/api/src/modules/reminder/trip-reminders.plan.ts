import {
  ReminderTargetType,
  ReminderType,
} from '../../models/reminder/reminder.enums';
import type { ScheduleReminder } from './reminder.service';
import {
  addDays,
  formatMinutes,
  zonedToUtc,
} from '../../common/utils/zoned-time';

/** Times are on the destination's clock. */
const EVE_AT = 18 * 60;
const BRIEF_AT = 8 * 60;
/** The brief comes an hour before an early start, but not before 06:00. */
const BRIEF_LEAD = 60;
const BRIEF_EARLIEST = 6 * 60;
const REFLECTION_AT = 18 * 60;

/** How many of the day's plans the morning brief lists. */
const BRIEF_ITEMS = 3;

const EVENT_MAX = 200;
const DESCRIPTION_MAX = 2000;

export interface PlanActivity {
  title: string;
  /** Minutes past midnight, destination time. */
  minutes: number;
}

export interface PlanDay {
  /** yyyy-MM-dd */
  date: string;
  dayNumber: number;
  title: string | null;
  activities: PlanActivity[];
}

export interface TripReminderInput {
  userId: string;
  tripId: string;
  title: string;
  /** "Edinburgh, Scotland" */
  destination: string;
  timeZone: string;
  /** yyyy-MM-dd */
  startDate: string;
  endDate: string;
  days: PlanDay[];
}

const clip = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;

/** "Edinburgh, Scotland" -> "Edinburgh" */
export const placeName = (destination: string) =>
  destination.split(',')[0].trim() || destination;

const at = (activity: PlanActivity) =>
  `${activity.title} at ${formatMinutes(activity.minutes)}`;

function byTime(day: PlanDay) {
  return [...day.activities].sort((a, b) => a.minutes - b.minutes);
}

function eveMessage(input: TripReminderInput, first?: PlanActivity) {
  const opener = `${input.title} starts tomorrow.`;
  const firstUp = first ? ` First up: ${at(first)}.` : '';

  return `${opener}${firstUp} Your plan and the forecast are in Today.`;
}

function briefMessage(activities: PlanActivity[]) {
  if (!activities.length) {
    return 'Nothing planned today, so take it at your own pace.';
  }

  const listed = activities.slice(0, BRIEF_ITEMS).map(at).join(', then ');
  const more = activities.length - BRIEF_ITEMS;

  return more > 0
    ? `${listed}, and ${more} more. Open Today for the weather and directions.`
    : `${listed}. Open Today for the weather and directions.`;
}

/**
 * The reminders a saved trip gets, on the destination's clock: the evening
 * before, a brief each morning with the day's first plans, and an invitation
 * to reflect the evening after. Only those still in the future are returned.
 */
export function planTripReminders(
  input: TripReminderInput,
  now: Date,
): ScheduleReminder[] {
  const place = placeName(input.destination);
  const days = [...input.days].sort((a, b) => a.date.localeCompare(b.date));

  const base = {
    userId: input.userId,
    tripId: input.tripId,
    targetType: ReminderTargetType.TRIP,
    targetId: input.tripId,
  };

  const reminders: ScheduleReminder[] = [];

  reminders.push({
    ...base,
    type: ReminderType.TRIP_EVE,
    event: clip(`${place} tomorrow`, EVENT_MAX),
    description: clip(
      eveMessage(input, days[0] ? byTime(days[0])[0] : undefined),
      DESCRIPTION_MAX,
    ),
    triggerAt: zonedToUtc(addDays(input.startDate, -1), EVE_AT, input.timeZone),
  });

  for (const day of days) {
    const activities = byTime(day);
    const firstAt = activities[0]?.minutes ?? BRIEF_AT + BRIEF_LEAD;
    const briefAt = Math.max(
      BRIEF_EARLIEST,
      Math.min(BRIEF_AT, firstAt - BRIEF_LEAD),
    );

    const heading = day.title
      ? `Day ${day.dayNumber} in ${place}: ${day.title}`
      : `Day ${day.dayNumber} in ${place}`;

    reminders.push({
      ...base,
      type: ReminderType.DAILY_BRIEF,
      event: clip(heading, EVENT_MAX),
      description: clip(briefMessage(activities), DESCRIPTION_MAX),
      triggerAt: zonedToUtc(day.date, briefAt, input.timeZone),
    });
  }

  reminders.push({
    ...base,
    type: ReminderType.TRIP_REFLECTION,
    event: clip(`How was ${place}?`, EVENT_MAX),
    description:
      "Note a few things that stood out while they're fresh. Voyager will shape them into a reflection for you to review.",
    triggerAt: zonedToUtc(
      addDays(input.endDate, 1),
      REFLECTION_AT,
      input.timeZone,
    ),
  });

  return reminders.filter((r) => r.triggerAt.getTime() > now.getTime());
}
