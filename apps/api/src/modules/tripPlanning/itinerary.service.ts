import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import type { Activity } from 'src/models/activity/activity.model';
import type { TripDay } from 'src/models/day/tripDay.model';
import type { TripStay } from 'src/models/stay/tripStay.model';
import type { Trip } from 'src/models/trip/trip.model';
import type { TripPlanContext } from 'src/models/trip/tripPlanContext.model';
import { TravelerStatus } from 'src/models/traveler/traveler.enums';
import type { Traveler } from 'src/models/traveler/traveler.model';
import type { WeatherOutlook } from './options/trip-options.types';
import { tripWeather } from './options/trip-weather';
import type { StoredPlanContext } from './tripPlan.types';

/** Only what a client needs to render a trip; no audit or internal fields. */
const TRIP_FIELDS =
  'ownerUserId title description startDate endDate status visibility totalTravelers totalStays totalDays totalActivities';
const STAY_FIELDS =
  'tripId title description arrivalDate departureDate status totalDays totalActivities sortOrder planningNotes';
const DAY_FIELDS =
  'stayId date dayNumber title summary status totalActivities sortOrder';
const ACTIVITY_FIELDS =
  'tripDayId title description category type source status startTime endTime estimatedDuration estimatedCost isFlexible timeOfDay isCompleted sortOrder';

type Plain<T> = T & { _id: Types.ObjectId };

/**
 * A trip with its stays, days and activities in one response, so clients do
 * not need a request per day. Four queries regardless of trip length.
 */
@Injectable()
export class ItineraryService {
  constructor(
    @InjectModel('Trip') private readonly tripModel: Model<Trip>,
    @InjectModel('TripStay') private readonly stayModel: Model<TripStay>,
    @InjectModel('TripDay') private readonly dayModel: Model<TripDay>,
    @InjectModel('Activity') private readonly activityModel: Model<Activity>,
    @InjectModel('TripPlanContext')
    private readonly contextModel: Model<TripPlanContext>,
    @InjectModel('Traveler') private readonly travelerModel: Model<Traveler>,
  ) {}

  /**
   * The trip for its owner or a member who joined it, with which one they
   * are; a 404 for malformed ids and everyone else.
   */
  private async ownTrip(userId: string, tripId: string) {
    if (!Types.ObjectId.isValid(tripId)) {
      throw new NotFoundException('Trip not found');
    }

    const trip = await this.tripModel
      .findOne({ _id: tripId, isDeleted: false })
      .select(TRIP_FIELDS)
      .lean<Plain<Trip>>();

    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

    if (String(trip.ownerUserId) === userId) {
      return { ...trip, access: 'owner' as const };
    }

    const member =
      Types.ObjectId.isValid(userId) &&
      (await this.travelerModel.exists({
        tripId: trip._id,
        userId: new Types.ObjectId(userId),
        status: TravelerStatus.CONFIRMED,
        isDeleted: false,
      }));
    if (!member) {
      throw new NotFoundException('Trip not found');
    }

    return { ...trip, access: 'member' as const };
  }

  /**
   * Current weather for a saved trip's dates: a forecast once the trip is
   * close, a guide from last year before that. Past trips have none.
   */
  async weather(userId: string, tripId: string): Promise<WeatherOutlook> {
    const trip = await this.ownTrip(userId, tripId);
    const today = new Date(new Date().toISOString().slice(0, 10));

    if (trip.endDate < today) {
      return {
        status: 'empty',
        items: [],
        note: 'This trip has already happened.',
      };
    }

    const stay = await this.stayModel
      .findOne({ tripId: trip._id, isDeleted: false })
      .sort({ sortOrder: 1 })
      .select('title')
      .lean<Plain<TripStay>>();

    if (!stay) {
      return { status: 'empty', items: [], note: 'No destination to check.' };
    }

    const day = (date: Date) => date.toISOString().slice(0, 10);

    try {
      return await tripWeather(
        stay.title,
        day(trip.startDate),
        day(trip.endDate),
      );
    } catch {
      return {
        status: 'unavailable',
        items: [],
        note: "Weather isn't available right now.",
      };
    }
  }

  async get(userId: string, tripId: string) {
    // Not-found for malformed ids and other people's trips alike, so ids
    // cannot be probed.
    const { access, ...trip } = await this.ownTrip(userId, tripId);

    const stays = await this.stayModel
      .find({ tripId: trip._id, isDeleted: false })
      .select(STAY_FIELDS)
      .sort({ sortOrder: 1 })
      .lean<Plain<TripStay>[]>();

    const days = stays.length
      ? await this.dayModel
          .find({ stayId: { $in: stays.map((s) => s._id) }, isDeleted: false })
          .select(DAY_FIELDS)
          .sort({ sortOrder: 1 })
          .lean<Plain<TripDay>[]>()
      : [];

    const activities = days.length
      ? await this.activityModel
          .find({
            tripDayId: { $in: days.map((d) => d._id) },
            isDeleted: false,
          })
          .select(ACTIVITY_FIELDS)
          .sort({ sortOrder: 1 })
          .lean<Plain<Activity>[]>()
      : [];

    const context = await this.contextModel
      .findOne({ tripId: trip._id, isDeleted: false })
      .select('currency stay options picks')
      .lean<StoredPlanContext>();

    return {
      trip,
      /** "member": joined by invite; can see the plan but not change it. */
      access,
      // What the plan was built from; null for trips saved before this existed.
      context: context
        ? {
            currency: context.currency,
            stay: context.stay,
            options: context.options,
            picks: context.picks,
          }
        : null,
      stays: stays.map((stay) => ({
        ...stay,
        days: days
          .filter((day) => day.stayId.equals(stay._id))
          .map((day) => ({
            ...day,
            activities: activities.filter((activity) =>
              activity.tripDayId.equals(day._id),
            ),
          })),
      })),
    };
  }
}
