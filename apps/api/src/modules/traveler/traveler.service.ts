import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { TripService } from '../trip/trip.service';

import { TravelerRepository } from './traveler.repository';

import {
  TravelerRole,
  TravelerStatus,
} from 'src/models/traveler/traveler.enums';
import { TripRepository } from '../trip/trip.repository';
import type { CreateTravelerInput } from './schema/create-traveler.schema';
import type { UpdateTravelerInput } from './schema/update-traveler.schema';

@Injectable()
export class TravelerService {
  constructor(
    private readonly travelerRepository: TravelerRepository,
    private readonly tripService: TripService,
    private readonly tripRepository: TripRepository,
  ) {}

  async create(ownerUserId: string, payload: CreateTravelerInput) {
    // Verify trip belongs to logged in user
    await this.tripService.ensureTripOwner(payload.tripId, ownerUserId);

    const existingTraveler = await this.travelerRepository.findByTripAndUser(
      payload.tripId,
      ownerUserId,
    );

    if (payload.userId && existingTraveler) {
      throw new BadRequestException('Traveler already exists in this trip');
    }

    const { tripId, userId, ...rest } = payload;

    return this.travelerRepository.create({
      tripId: new Types.ObjectId(tripId),
      userId: userId ? new Types.ObjectId(userId) : null,
      ...rest,
      role: payload.role ?? TravelerRole.MEMBER,
      status: payload.status ?? TravelerStatus.CONFIRMED,
    });
  }

  async findAll(ownerUserId: string, tripId: string) {
    await this.tripService.ensureTripOwner(tripId, ownerUserId);

    return this.travelerRepository.findAllByTrip(tripId);
  }

  async update(ownerUserId: string, id: string, payload: UpdateTravelerInput) {
    const traveler = await this.travelerRepository.findById(id);

    if (!traveler) {
      throw new NotFoundException('Traveler not found');
    }

    await this.tripService.ensureTripOwner(
      traveler.tripId.toString(),
      ownerUserId,
    );

    return this.travelerRepository.updateById(id, payload);
  }

  async delete(ownerUserId: string, id: string) {
    const traveler = await this.travelerRepository.findById(id);

    if (!traveler) {
      throw new NotFoundException('Traveler not found');
    }

    await this.tripService.ensureTripOwner(
      traveler.tripId.toString(),
      ownerUserId,
    );

    return this.travelerRepository.softDeleteById(id);
  }
}
