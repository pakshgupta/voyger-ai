import { Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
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
    return this.tripRepository.findAllByUser(userId);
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
