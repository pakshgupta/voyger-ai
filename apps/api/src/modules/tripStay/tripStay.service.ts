import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';

import { TripService } from '../trip/trip.service';

import { TripStayStatus } from 'src/models/stay/tripStay.enums';
import type { CreateTripStayInput } from './schema/create-trip-stay.schema';
import type { UpdateTripStayInput } from './schema/update-trip-stay.schema';
import { TripStayRepository } from './tripStay.repository';

@Injectable()
export class TripStayService {
  constructor(
    private readonly tripStayRepository: TripStayRepository,
    private readonly tripService: TripService,
  ) {}

  async create(ownerUserId: string, payload: CreateTripStayInput) {
    const trip = await this.tripService.ensureTripOwner(
      payload.tripId,
      ownerUserId,
    );

    if (payload.arrivalDate < trip.startDate) {
      throw new BadRequestException(
        'Arrival date cannot be before trip start date',
      );
    }

    if (payload.departureDate > trip.endDate) {
      throw new BadRequestException(
        'Departure date cannot be after trip end date',
      );
    }

    const totalDays =
      Math.ceil(
        (payload.departureDate.getTime() - payload.arrivalDate.getTime()) /
          (1000 * 60 * 60 * 24),
      ) + 1;

    const { tripId, googlePlaceId, stayLocationId, ...rest } = payload;

    return this.tripStayRepository.create({
      tripId: new Types.ObjectId(tripId),
      googlePlaceId,
      stayLocationId: stayLocationId
        ? new Types.ObjectId(stayLocationId)
        : null,

      ...rest,

      totalDays,

      totalActivities: 0,

      status: payload.status ?? TripStayStatus.PLANNED,
    });
  }

  async findAll(ownerUserId: string, tripId: string) {
    await this.tripService.ensureTripOwner(tripId, ownerUserId);

    return this.tripStayRepository.findAllByTrip(tripId);
  }

  async update(ownerUserId: string, id: string, payload: UpdateTripStayInput) {
    const stay = await this.tripStayRepository.findById(id);

    if (!stay) {
      throw new NotFoundException('Stay not found');
    }

    await this.tripService.ensureTripOwner(stay.tripId.toString(), ownerUserId);

    return this.tripStayRepository.updateById(id, payload);
  }

  async delete(ownerUserId: string, id: string) {
    const stay = await this.tripStayRepository.findById(id);

    if (!stay) {
      throw new NotFoundException('Stay not found');
    }

    await this.tripService.ensureTripOwner(stay.tripId.toString(), ownerUserId);

    return this.tripStayRepository.softDeleteById(id);
  }

  async ensureStayOwner(stayId: string, ownerUserId: string) {
    const stay = await this.tripStayRepository.findById(stayId);

    if (!stay) {
      throw new NotFoundException('Stay not found');
    }

    await this.tripService.ensureTripOwner(stay.tripId.toString(), ownerUserId);

    return stay;
  }
}
