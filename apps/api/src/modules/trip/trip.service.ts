import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Activity } from 'src/models/activity/activity.model';
import { TripDay } from 'src/models/day/tripDay.model';
import { TripStay } from 'src/models/stay/tripStay.model';
import { TripStatus } from 'src/models/trip/trip.enums';
import {
  TravelerRole,
  TravelerStatus,
} from 'src/models/traveler/traveler.enums';
import type { Traveler } from 'src/models/traveler/traveler.model';
import { CreateTripInput } from './schema/create-trip.schema';
import { UpdateTripInput } from './schema/update-trip.schema';
import { TripRemindersService } from '../reminder/trip-reminders.service';
import { TripRepository } from './trip.repository';

/** Statuses after which a trip gets no more reminders. */
const CLOSED = new Set<TripStatus>([
  TripStatus.CANCELLED,
  TripStatus.COMPLETED,
  TripStatus.ARCHIVED,
]);

@Injectable()
export class TripService {
  constructor(
    private readonly tripRepository: TripRepository,
    private readonly tripReminders: TripRemindersService,
    @InjectModel('TripStay')
    private readonly tripStayModel: Model<TripStay>,
    @InjectModel('TripDay')
    private readonly tripDayModel: Model<TripDay>,
    @InjectModel('Activity')
    private readonly activityModel: Model<Activity>,
    @InjectModel('Traveler')
    private readonly travelerModel: Model<Traveler>,
  ) {}

  async create(userId: string, payload: CreateTripInput) {
    const { primaryPlaceId, ...rest } = payload;
    const totalDays =
      Math.ceil(
        (payload.endDate.getTime() - payload.startDate.getTime()) /
          (1000 * 60 * 60 * 24),
      ) + 1;
    return this.tripRepository.create({
      ownerUserId: new Types.ObjectId(userId),
      primaryPlaceId: new Types.ObjectId(primaryPlaceId),
      ...rest,
      totalDays,
      totalTravelers: 1,
      totalActivities: 0,
      totalStays: 0,
      planningVersion: 1,
      status: TripStatus.DRAFT,
    });
  }

  /** The user's own trips and the ones they joined, each with `access`. */
  async findAll(userId: string) {
    const joined = Types.ObjectId.isValid(userId)
      ? await this.travelerModel
          .find({
            userId: new Types.ObjectId(userId),
            status: TravelerStatus.CONFIRMED,
            role: { $ne: TravelerRole.OWNER },
            isDeleted: false,
          })
          .select('tripId')
          .lean<{ tripId: Types.ObjectId }[]>()
      : [];
    const trips = await this.tripRepository.findAllByUser(
      userId,
      joined.map((j) => j.tripId),
    );
    const access = (trip: { ownerUserId: unknown }) =>
      String(trip.ownerUserId) === userId ? 'owner' : 'member';

    // Trips saved before `destination` existed borrow their stay's name.
    const unnamed = trips.filter((t) => !t.destination).map((t) => t._id);
    if (unnamed.length === 0) {
      return trips.map((trip) => ({ ...trip.toJSON(), access: access(trip) }));
    }

    const stays = await this.tripStayModel
      .find({ tripId: { $in: unnamed }, isDeleted: false })
      .sort({ sortOrder: 1 })
      .select('tripId title')
      .lean();
    const placeOf = new Map<string, string>();
    for (const stay of stays) {
      const key = String(stay.tripId);
      if (!placeOf.has(key)) placeOf.set(key, stay.title);
    }

    return trips.map((trip) => {
      const json = { ...trip.toJSON(), access: access(trip) };
      return trip.destination
        ? json
        : { ...json, destination: placeOf.get(String(trip._id)) ?? null };
    });
  }

  async findById(id: string) {
    const trip = await this.tripRepository.findById(id);
    if (!trip || trip.get('isDeleted')) {
      throw new NotFoundException('Trip not found');
    }

    return trip;
  }

  async update(id: string, ownerUserId: string, payload: UpdateTripInput) {
    await this.ensureTripOwner(id, ownerUserId);
    const updated = await this.tripRepository.updateById(id, payload);

    // Keep reminders in step with the trip.
    if (payload.status && CLOSED.has(payload.status)) {
      await this.tripReminders.cancelForTrip(id);
    } else if (payload.startDate || payload.endDate) {
      await this.tripReminders.rescheduleForTrip(ownerUserId, id);
    }

    return updated;
  }

  /**
   * Soft-deletes the trip with its stays, days and plans, and cancels its
   * reminders. Memories and photos stay: they're the traveler's, not the
   * trip's, and only lose their link to it.
   */
  async delete(id: string, ownerUserId: string) {
    await this.ensureTripOwner(id, ownerUserId);
    await this.tripReminders.cancelForTrip(id);

    const gone = { isDeleted: true, deletedAt: new Date() };
    const stayIds = await this.tripStayModel
      .find({ tripId: id, isDeleted: false })
      .distinct('_id');
    const dayIds = await this.tripDayModel
      .find({ stayId: { $in: stayIds }, isDeleted: false })
      .distinct('_id');

    await this.activityModel.updateMany(
      { tripDayId: { $in: dayIds }, isDeleted: false },
      gone,
    );
    await this.tripDayModel.updateMany({ _id: { $in: dayIds } }, gone);
    await this.tripStayModel.updateMany({ _id: { $in: stayIds } }, gone);

    return this.tripRepository.softDeleteById(id);
  }

  async ensureTripOwner(tripId: string, ownerUserId: string) {
    const trip = await this.tripRepository.findByIdAndOwner(
      tripId,
      ownerUserId,
    );

    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

    return trip;
  }
}
