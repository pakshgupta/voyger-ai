import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import {
  addDays,
  daysBetween,
  formatMinutes,
  storedWallClock,
  wallClockIn,
  type WallClock,
} from '../../common/utils/zoned-time';
import type { Activity } from '../../models/activity/activity.model';
import type { TripDay } from '../../models/day/tripDay.model';
import type { TripStay } from '../../models/stay/tripStay.model';
import {
  TravelerRole,
  TravelerStatus,
} from '../../models/traveler/traveler.enums';
import type { Traveler } from '../../models/traveler/traveler.model';
import { TripStatus } from '../../models/trip/trip.enums';
import type { Trip } from '../../models/trip/trip.model';
import type { TripPlanContext } from '../../models/trip/tripPlanContext.model';
import { ReminderService } from '../reminder/reminder.service';
import { TripRemindersService } from '../reminder/trip-reminders.service';
import type { WeatherDay } from '../tripPlanning/options/trip-options.types';
import {
  destinationTimeZone,
  tripWeather,
} from '../tripPlanning/options/trip-weather';
import type {
  TodayActivity,
  TodayDay,
  TodayReminder,
  TodayTrip,
  TodayView,
} from './today.types';

type Plain<T> = T & { _id: Types.ObjectId };

/** Trips that can still be today's or next: not over, not called off. */
const LIVE_STATUSES = [
  TripStatus.DRAFT,
  TripStatus.CONFIRMED,
  TripStatus.UPCOMING,
  TripStatus.ONGOING,
];

/** Forecasts reach about two weeks; beyond that weather isn't shown here. */
const FORECAST_DAYS = 15;

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/**
 * What matters today, on the destination's clock: the trip in progress (or
 * the next one), today's plans, tomorrow's, the weather, and the reminders
 * Voyager will send. Also makes sure the trip's reminders are scheduled, so
 * trips saved before reminders existed get them too.
 *
 * Trips friends invited you to count as well; those are read-only here, and
 * their reminders are the owner's.
 */
@Injectable()
export class TodayService {
  private readonly logger = new Logger(TodayService.name);

  constructor(
    @InjectModel('Trip') private readonly tripModel: Model<Trip>,
    @InjectModel('TripStay') private readonly stayModel: Model<TripStay>,
    @InjectModel('TripDay') private readonly dayModel: Model<TripDay>,
    @InjectModel('Activity') private readonly activityModel: Model<Activity>,
    @InjectModel('TripPlanContext')
    private readonly contextModel: Model<TripPlanContext>,
    @InjectModel('Traveler') private readonly travelerModel: Model<Traveler>,
    private readonly reminderService: ReminderService,
    private readonly tripReminders: TripRemindersService,
  ) {}

  async get(userId: string, now = new Date()): Promise<TodayView> {
    // A day either side of UTC covers every zone; exact dates are checked
    // on the destination's clock below.
    const joined = await this.joinedTripIds(userId);
    const trips = await this.tripModel
      .find({
        $or: [{ ownerUserId: userId }, { _id: { $in: joined } }],
        isDeleted: false,
        status: { $in: LIVE_STATUSES },
        endDate: { $gte: new Date(`${addDays(isoDate(now), -1)}T00:00:00Z`) },
      })
      .select('ownerUserId title startDate endDate totalDays status')
      .sort({ startDate: 1 })
      .limit(5)
      .lean<Plain<Trip>[]>();

    for (const trip of trips) {
      const view = await this.viewFor(userId, trip, now);
      if (view) return view;
    }

    return { state: 'none', local: this.clock(null, now) };
  }

  /** Trips the user joined through an invite (not their own). */
  private async joinedTripIds(userId: string): Promise<Types.ObjectId[]> {
    if (!Types.ObjectId.isValid(userId)) return [];

    const joined = await this.travelerModel
      .find({
        userId: new Types.ObjectId(userId),
        status: TravelerStatus.CONFIRMED,
        role: { $ne: TravelerRole.OWNER },
        isDeleted: false,
      })
      .select('tripId')
      .lean<{ tripId: Types.ObjectId }[]>();
    return joined.map((j) => j.tripId);
  }

  /** The view for this trip, or null if it has already ended there. */
  private async viewFor(
    userId: string,
    trip: Plain<Trip>,
    now: Date,
  ): Promise<TodayView | null> {
    const stays = await this.stayModel
      .find({ tripId: trip._id, isDeleted: false })
      .select('title sortOrder')
      .sort({ sortOrder: 1 })
      .lean<Plain<TripStay>[]>();

    const destination = stays[0]?.title ?? trip.title;
    const timeZone = await this.timeZoneFor(destination);
    const local = this.clock(timeZone, now);

    const start = isoDate(trip.startDate);
    const end = isoDate(trip.endDate);

    if (local.date > end) return null;

    const traveling = local.date >= start;
    const days = await this.daysOf(stays);

    const today = traveling
      ? (days.find((d) => d.date === local.date) ?? null)
      : (days[0] ?? null);
    const tomorrow = traveling
      ? (days.find((d) => d.date === addDays(local.date, 1)) ?? null)
      : null;

    const access = String(trip.ownerUserId) === userId ? 'owner' : 'member';

    const [weather, reminders, context] = await Promise.all([
      this.weatherFor(destination, traveling ? local.date : start, now),
      access === 'owner'
        ? this.remindersFor(userId, trip._id.toString(), now)
        : Promise.resolve([]),
      this.contextModel
        .findOne({ tripId: trip._id, isDeleted: false })
        .select('stay')
        .lean<Pick<TripPlanContext, 'stay'>>(),
    ]);

    return {
      state: traveling ? 'traveling' : 'upcoming',
      access,
      local,
      timeZone,
      trip: {
        _id: trip._id.toString(),
        title: trip.title,
        destination,
        startDate: start,
        endDate: end,
        totalDays: days.length || trip.totalDays,
      },
      dayNumber: traveling ? daysBetween(start, local.date) + 1 : null,
      daysUntil: traveling ? 0 : daysBetween(local.date, start),
      today,
      tomorrow,
      stay: (context?.stay as TodayTrip['stay']) ?? null,
      weather,
      reminders,
    };
  }

  private clock(timeZone: string | null, now: Date): TodayView['local'] {
    const wall: WallClock = timeZone
      ? wallClockIn(timeZone, now)
      : {
          date: isoDate(now),
          minutes: now.getUTCHours() * 60 + now.getUTCMinutes(),
        };

    return { date: wall.date, time: formatMinutes(wall.minutes) };
  }

  private async timeZoneFor(destination: string) {
    try {
      return await destinationTimeZone(destination);
    } catch (error) {
      this.logger.warn(`Time zone lookup failed: ${String(error)}`);
      return null;
    }
  }

  private async daysOf(stays: Plain<TripStay>[]): Promise<TodayDay[]> {
    if (!stays.length) return [];

    const days = await this.dayModel
      .find({ stayId: { $in: stays.map((s) => s._id) }, isDeleted: false })
      .select('date dayNumber title summary sortOrder')
      .sort({ sortOrder: 1 })
      .lean<Plain<TripDay>[]>();

    const activities = days.length
      ? await this.activityModel
          .find({
            tripDayId: { $in: days.map((d) => d._id) },
            isDeleted: false,
          })
          .select(
            'tripDayId title description category status isFlexible startTime endTime isCompleted sortOrder',
          )
          .lean<Plain<Activity>[]>()
      : [];

    return days.map((day) => ({
      _id: day._id.toString(),
      date: isoDate(day.date),
      dayNumber: day.dayNumber,
      title: day.title ?? null,
      summary: day.summary ?? null,
      activities: activities
        .filter((a) => a.tripDayId.equals(day._id))
        .map((a): TodayActivity => ({
          _id: a._id.toString(),
          title: a.title,
          description: a.description ?? null,
          category: a.category,
          start: formatMinutes(storedWallClock(a.startTime).minutes),
          end: formatMinutes(storedWallClock(a.endTime).minutes),
          isCompleted: a.isCompleted,
          status: a.status,
          pinned: a.isFlexible === false,
        }))
        .sort((x, y) => x.start.localeCompare(y.start)),
    }));
  }

  /** The forecast for one date, or null (too far out, or unavailable). */
  private async weatherFor(
    destination: string,
    date: string,
    now: Date,
  ): Promise<WeatherDay | null> {
    if (daysBetween(isoDate(now), date) > FORECAST_DAYS) return null;

    try {
      const outlook = await tripWeather(destination, date, date, now);

      return outlook.basis === 'forecast'
        ? (outlook.items.find((d) => d.date === date) ?? null)
        : null;
    } catch {
      return null;
    }
  }

  private async remindersFor(
    userId: string,
    tripId: string,
    now: Date,
  ): Promise<TodayReminder[]> {
    // Trips saved before reminders existed get them on first visit.
    await this.tripReminders.scheduleForTrip(userId, tripId, now);

    const reminders = await this.reminderService.findForTrip(userId, tripId);

    return reminders.map((r) => ({
      _id: r._id.toString(),
      type: r.type,
      event: r.event,
      triggerAt: r.triggerAt.toISOString(),
      status: r.status,
    }));
  }
}
