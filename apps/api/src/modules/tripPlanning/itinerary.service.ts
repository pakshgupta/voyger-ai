import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import type { Activity } from 'src/models/activity/activity.model';
import type { TripDay } from 'src/models/day/tripDay.model';
import type { TripStay } from 'src/models/stay/tripStay.model';
import type { Trip } from 'src/models/trip/trip.model';

/** Only what a client needs to render a trip; no audit or internal fields. */
const TRIP_FIELDS =
  'title description startDate endDate status visibility totalTravelers totalStays totalDays totalActivities';
const STAY_FIELDS =
  'tripId title description arrivalDate departureDate status totalDays totalActivities sortOrder planningNotes';
const DAY_FIELDS =
  'stayId date dayNumber title summary status totalActivities sortOrder';
const ACTIVITY_FIELDS =
  'tripDayId title description category type status startTime endTime estimatedDuration estimatedCost isCompleted sortOrder';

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
  ) {}

  async get(userId: string, tripId: string) {
    // Not-found for malformed ids and other people's trips alike, so ids
    // cannot be probed.
    if (!Types.ObjectId.isValid(tripId)) {
      throw new NotFoundException('Trip not found');
    }

    const trip = await this.tripModel
      .findOne({ _id: tripId, ownerUserId: userId, isDeleted: false })
      .select(TRIP_FIELDS)
      .lean<Plain<Trip>>();

    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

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

    return {
      trip,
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
