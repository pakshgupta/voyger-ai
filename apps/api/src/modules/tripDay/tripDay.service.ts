import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';

import { TripDayStatus } from 'src/models/day/tripDay.enums';
import { TripStayService } from '../tripStay/tripStay.service';
import type { CreateTripDayInput } from './schema/create-trip-day.schema';
import type { UpdateTripDayInput } from './schema/update-trip-day.schema';
import { TripDayRepository } from './tripDay.repository';

@Injectable()
export class TripDayService {
  constructor(
    private readonly tripDayRepository: TripDayRepository,
    private readonly tripStayService: TripStayService,
  ) {}

  async create(ownerUserId: string, payload: CreateTripDayInput) {
    const stay = await this.tripStayService.ensureStayOwner(
      payload.stayId,
      ownerUserId,
    );

    if (payload.date < stay.arrivalDate) {
      throw new BadRequestException('Day date cannot be before arrival date');
    }

    if (payload.date > stay.departureDate) {
      throw new BadRequestException('Day date cannot be after departure date');
    }

    const existingDay = await this.tripDayRepository.findByStayAndDayNumber(
      payload.stayId,
      payload.dayNumber,
    );

    if (existingDay) {
      throw new BadRequestException('Day already exists');
    }

    const { stayId, ...rest } = payload;

    return this.tripDayRepository.create({
      stayId: new Types.ObjectId(stayId),

      ...rest,

      totalActivities: 0,
      estimatedWalkingDistance: 0,
      estimatedTravelTime: 0,
      status: payload.status ?? TripDayStatus.PLANNED,
    });
  }

  async findAll(ownerUserId: string, stayId: string) {
    await this.tripStayService.ensureStayOwner(stayId, ownerUserId);

    return this.tripDayRepository.findAllByStay(stayId);
  }

  async update(ownerUserId: string, id: string, payload: UpdateTripDayInput) {
    const day = await this.tripDayRepository.findById(id);

    if (!day) {
      throw new NotFoundException('Trip day not found');
    }

    await this.tripStayService.ensureStayOwner(
      day.stayId.toString(),
      ownerUserId,
    );

    return this.tripDayRepository.updateById(id, payload);
  }

  async delete(ownerUserId: string, id: string) {
    const day = await this.tripDayRepository.findById(id);

    if (!day) {
      throw new NotFoundException('Trip day not found');
    }

    await this.tripStayService.ensureStayOwner(
      day.stayId.toString(),
      ownerUserId,
    );

    return this.tripDayRepository.softDeleteById(id);
  }

  async ensureDayOwner(dayId: string, ownerUserId: string) {
    const day = await this.tripDayRepository.findById(dayId);

    if (!day) {
      throw new NotFoundException('Trip day not found');
    }

    await this.tripStayService.ensureStayOwner(
      day.stayId.toString(),
      ownerUserId,
    );

    return day;
  }
}
