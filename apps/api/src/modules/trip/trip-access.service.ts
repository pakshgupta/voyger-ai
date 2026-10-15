import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import type { Activity } from 'src/models/activity/activity.model';
import type { TripDay } from 'src/models/day/tripDay.model';
import type { TripStay } from 'src/models/stay/tripStay.model';

/**
 * Answers "does this plan belong to that trip?" for things that link to a
 * plan (photos, memories). The trip's owner is checked by the caller.
 */
@Injectable()
export class TripAccessService {
  constructor(
    @InjectModel('Activity') private readonly activityModel: Model<Activity>,
    @InjectModel('TripDay') private readonly dayModel: Model<TripDay>,
    @InjectModel('TripStay') private readonly stayModel: Model<TripStay>,
  ) {}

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
