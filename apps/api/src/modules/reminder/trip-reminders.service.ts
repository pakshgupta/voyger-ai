import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import { storedWallClock } from '../../common/utils/zoned-time';
import type { Activity } from '../../models/activity/activity.model';
import type { TripDay } from '../../models/day/tripDay.model';
import type { TripStay } from '../../models/stay/tripStay.model';
import { ReminderType } from '../../models/reminder/reminder.enums';
import { TripStatus } from '../../models/trip/trip.enums';
import type { Trip } from '../../models/trip/trip.model';
import { destinationTimeZone } from '../tripPlanning/options/trip-weather';
import { ReminderService } from './reminder.service';
import { planTripReminders, type PlanDay } from './trip-reminders.plan';

type Plain<T> = T & { _id: Types.ObjectId };

/** The reminders this service makes; others on the trip are the traveler's. */
const TRIP_REMINDER_TYPES = [
  ReminderType.TRIP_EVE,
  ReminderType.DAILY_BRIEF,
  ReminderType.TRIP_REFLECTION,
];

/** Trips that are over or called off get no reminders. */
const NO_REMINDERS = new Set<string>([
  TripStatus.CANCELLED,
  TripStatus.COMPLETED,
  TripStatus.ARCHIVED,
]);

/**
 * Schedules the reminders a saved trip gets (see `planTripReminders`), on the
 * destination's clock. Idempotent: a trip that already has reminders is left
 * alone, so this is safe to call on save and again later for older trips.
 */
@Injectable()
export class TripRemindersService {
  private readonly logger = new Logger(TripRemindersService.name);
  /** Scheduling in progress per trip, so overlapping calls don't double up. */
  private readonly inFlight = new Map<string, Promise<number>>();

  constructor(
    private readonly reminderService: ReminderService,
    @InjectModel('Trip') private readonly tripModel: Model<Trip>,
    @InjectModel('TripStay') private readonly stayModel: Model<TripStay>,
    @InjectModel('TripDay') private readonly dayModel: Model<TripDay>,
    @InjectModel('Activity') private readonly activityModel: Model<Activity>,
  ) {}

  /**
   * Returns how many reminders were scheduled; 0 when there was nothing to
   * do. Never throws: a trip saves fine without reminders, and the next call
   * (Today does one) tries again.
   */
  async scheduleForTrip(
    userId: string,
    tripId: string,
    now = new Date(),
  ): Promise<number> {
    return this.run(tripId, () => this.schedule(userId, tripId, now, false));
  }

  /**
   * Replaces the trip's pending reminders with a fresh set, for when its
   * dates changed. Ones already sent stay in the history.
   */
  async rescheduleForTrip(
    userId: string,
    tripId: string,
    now = new Date(),
  ): Promise<number> {
    return this.run(tripId, async () => {
      await this.reminderService.cancelForTrip(tripId, TRIP_REMINDER_TYPES);
      return this.schedule(userId, tripId, now, true);
    });
  }

  /** The trip was cancelled or deleted: nothing more to remind about. */
  async cancelForTrip(tripId: string) {
    await this.run(tripId, async () => {
      await this.reminderService.cancelForTrip(tripId);
      return 0;
    });
  }

  private run(tripId: string, task: () => Promise<number>): Promise<number> {
    const running = this.inFlight.get(tripId);
    // Queue behind work in progress rather than racing it.
    const work = (running ?? Promise.resolve(0))
      .then(task)
      .catch((error) => {
        this.logger.warn(
          `Reminders for trip ${tripId} not scheduled: ${String(error)}`,
        );
        return 0;
      })
      .finally(() => {
        if (this.inFlight.get(tripId) === work) this.inFlight.delete(tripId);
      });

    this.inFlight.set(tripId, work);

    return work;
  }

  private async schedule(
    userId: string,
    tripId: string,
    now: Date,
    replacing: boolean,
  ) {
    if (!Types.ObjectId.isValid(tripId)) return 0;

    // Any status counts: a reminder the traveler cancelled stays cancelled.
    if (
      !replacing &&
      (await this.reminderService.hasAnyForTrip(tripId, TRIP_REMINDER_TYPES))
    ) {
      return 0;
    }

    const trip = await this.tripModel
      .findOne({ _id: tripId, ownerUserId: userId, isDeleted: false })
      .select('title startDate endDate status')
      .lean<Plain<Trip>>();

    if (!trip || NO_REMINDERS.has(trip.status)) return 0;

    const stays = await this.stayModel
      .find({ tripId: trip._id, isDeleted: false })
      .select('title sortOrder')
      .sort({ sortOrder: 1 })
      .lean<Plain<TripStay>[]>();

    const destination = stays[0]?.title;
    if (!destination) return 0;

    const timeZone = await destinationTimeZone(destination);

    if (!timeZone) {
      // Guessing a zone would put "good morning" in the middle of the night.
      this.logger.warn(`No time zone for "${destination}"; no reminders`);
      return 0;
    }

    const days = await this.dayModel
      .find({ stayId: { $in: stays.map((s) => s._id) }, isDeleted: false })
      .select('date dayNumber title')
      .lean<Plain<TripDay>[]>();

    const activities = days.length
      ? await this.activityModel
          .find({
            tripDayId: { $in: days.map((d) => d._id) },
            isDeleted: false,
          })
          .select('tripDayId title startTime')
          .lean<Plain<Activity>[]>()
      : [];

    const planDays: PlanDay[] = days.map((day) => ({
      date: day.date.toISOString().slice(0, 10),
      dayNumber: day.dayNumber,
      title: day.title ?? null,
      activities: activities
        .filter((a) => a.tripDayId.equals(day._id))
        .map((a) => ({
          title: a.title,
          minutes: storedWallClock(a.startTime).minutes,
        })),
    }));

    const reminders = planTripReminders(
      {
        userId,
        tripId,
        title: trip.title,
        destination,
        timeZone,
        startDate: trip.startDate.toISOString().slice(0, 10),
        endDate: trip.endDate.toISOString().slice(0, 10),
        days: planDays,
      },
      now,
    );

    for (const reminder of reminders) {
      await this.reminderService.schedule(reminder);
    }

    return reminders.length;
  }
}
