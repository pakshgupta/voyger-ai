import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import type { Activity } from 'src/models/activity/activity.model';
import type { TripDay } from 'src/models/day/tripDay.model';
import type { TripStay } from 'src/models/stay/tripStay.model';
import { TravelerStatus } from 'src/models/traveler/traveler.enums';
import type { Traveler } from 'src/models/traveler/traveler.model';
import type { Trip } from 'src/models/trip/trip.model';

export interface TripRole {
  /** "member": a friend who joined by invite. */
  role: 'owner' | 'member';
  /** Their place on the trip; the owner may not have one yet. */
  travelerId: Types.ObjectId | null;
}

/**
 * Who may touch a trip (its owner, and friends who joined it), and whether a
 * plan belongs to a trip, for things that link to one (photos, memories).
 */
@Injectable()
export class TripAccessService {
  constructor(
    @InjectModel('Activity') private readonly activityModel: Model<Activity>,
    @InjectModel('TripDay') private readonly dayModel: Model<TripDay>,
    @InjectModel('TripStay') private readonly stayModel: Model<TripStay>,
    @InjectModel('Trip') private readonly tripModel: Model<Trip>,
    @InjectModel('Traveler') private readonly travelerModel: Model<Traveler>,
  ) {}

  /** The user's role on the trip, or null when it isn't theirs to see. */
  async roleOn(userId: string, tripId: string): Promise<TripRole | null> {
    if (!Types.ObjectId.isValid(tripId) || !Types.ObjectId.isValid(userId)) {
      return null;
    }

    const trip = await this.tripModel
      .findOne({ _id: tripId, isDeleted: false })
      .select('ownerUserId')
      .lean<{ _id: Types.ObjectId; ownerUserId: Types.ObjectId }>();
    if (!trip) return null;

    const traveler = await this.travelerModel
      .findOne({
        tripId: trip._id,
        userId: new Types.ObjectId(userId),
        status: TravelerStatus.CONFIRMED,
        isDeleted: false,
      })
      .select('_id')
      .lean<{ _id: Types.ObjectId }>();

    if (String(trip.ownerUserId) === userId) {
      return { role: 'owner', travelerId: traveler?._id ?? null };
    }
    return traveler ? { role: 'member', travelerId: traveler._id } : null;
  }

  /** Names of everyone who has been on the trip, by user id. */
  async namesOn(tripId: string | Types.ObjectId): Promise<Map<string, string>> {
    const people = await this.travelerModel
      .find({ tripId, userId: { $ne: null } })
      .select('userId preferredName')
      .lean<{ userId: Types.ObjectId; preferredName: string }[]>();
    return new Map(people.map((p) => [String(p.userId), p.preferredName]));
  }

  async activityOnTrip(activityId: string, tripId: string): Promise<boolean> {
    if (
      !Types.ObjectId.isValid(activityId) ||
      !Types.ObjectId.isValid(tripId)
    ) {
      return false;
    }

    const activity = await this.activityModel
      .findOne({ _id: activityId, isDeleted: false })
      .select('tripDayId')
      .lean<{ tripDayId: Types.ObjectId }>();
    if (!activity) return false;

    const day = await this.dayModel
      .findOne({ _id: activity.tripDayId, isDeleted: false })
      .select('stayId')
      .lean<{ stayId: Types.ObjectId }>();
    if (!day) return false;

    return Boolean(
      await this.stayModel.exists({
        _id: day.stayId,
        tripId,
        isDeleted: false,
      }),
    );
  }
}
