import type {
  ReminderStatus,
  ReminderType,
} from '../../models/reminder/reminder.enums';
import type { WeatherDay } from '../tripPlanning/options/trip-options.types';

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

export interface TodayReminder {
  _id: string;
  type: ReminderType;
  event: string;
  /** ISO instant. */
  triggerAt: string;
  status: ReminderStatus;
}

export interface TodayTrip {
  state: 'traveling' | 'upcoming';
  /** "member": a friend's trip you joined; you can see it, not change it. */
  access: 'owner' | 'member';
  /** IANA zone of the destination; null if it couldn't be found (times are then UTC). */
  timeZone: string | null;
  trip: {
    _id: string;
    title: string;
    destination: string;
    /** yyyy-MM-dd */
    startDate: string;
    endDate: string;
    totalDays: number;
  };
  /** Day of the trip it is at the destination (1-based); null before it starts. */
  dayNumber: number | null;
  /** Days until the trip starts; 0 once it has. */
  daysUntil: number;
  /** Today's plan while traveling; the first day's before the trip. */
  today: TodayDay | null;
  /** Tomorrow's plan while traveling. */
  tomorrow: TodayDay | null;
  /** The hotel Voyager recommended, if the plan had one. */
  stay: { name: string; reason: string } | null;
  /** The forecast for today (or the first day), when there is one. */
  weather: WeatherDay | null;
  reminders: TodayReminder[];
}

export type TodayView = (TodayTrip | { state: 'none' }) & {
  /** The date and time it is now at the destination (UTC when there's no trip). */
  local: { date: string; time: string };
};
