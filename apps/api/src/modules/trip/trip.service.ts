import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { TripStay } from 'src/models/stay/tripStay.model';
import { TripStatus } from 'src/models/trip/trip.enums';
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

  async findAll(userId: string) {
    const trips = await this.tripRepository.findAllByUser(userId);

    // Trips saved before `destination` existed borrow their stay's name.
    const unnamed = trips.filter((t) => !t.destination).map((t) => t._id);
    if (unnamed.length === 0) return trips;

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
      const json = trip.toJSON();
      return trip.destination
        ? json
        : { ...json, destination: placeOf.get(String(trip._id)) ?? null };
    });
  }

  async findById(id: string) {
    const trip = await this.tripRepository.findById(id);
    if (!trip) {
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

  async delete(id: string, ownerUserId: string) {
    await this.ensureTripOwner(id, ownerUserId);
    await this.tripReminders.cancelForTrip(id);
    return this.tripRepository.deleteById(id);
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
