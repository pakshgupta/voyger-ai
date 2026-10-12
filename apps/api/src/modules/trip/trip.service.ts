import { Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { TripStatus } from 'src/models/trip/trip.enums';
import { CreateTripInput } from './schema/create-trip.schema';
import { UpdateTripInput } from './schema/update-trip.schema';
import { TripRepository } from './trip.repository';

@Injectable()
export class TripService {
  constructor(private readonly tripRepository: TripRepository) {}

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
    return this.tripRepository.updateById(id, payload);
  }

  async delete(id: string, ownerUserId: string) {
    await this.ensureTripOwner(id, ownerUserId);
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
