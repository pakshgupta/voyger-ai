import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';

import { ActivityRepository } from './activity.repository';

import {
  ActivitySource,
  ActivityStatus,
} from 'src/models/activity/activity.enums';
import { TripDayService } from '../tripDay/tripDay.service';
import type { CreateActivityInput } from './schema/create-activity.schema';
import type { UpdateActivityInput } from './schema/update-activity.schema';

@Injectable()
export class ActivityService {
  constructor(
    private readonly activityRepository: ActivityRepository,
    private readonly tripDayService: TripDayService,
  ) {}

  async create(ownerUserId: string, payload: CreateActivityInput) {
    await this.tripDayService.ensureDayOwner(payload.tripDayId, ownerUserId);

    if (payload.startTime > payload.endTime) {
      throw new BadRequestException('Start time must be before end time');
    }

    const existing = await this.activityRepository.findByTripDayAndSortOrder(
      payload.tripDayId,
      payload.sortOrder,
    );

    if (existing) {
      throw new BadRequestException('Sort order already exists');
    }

    const { tripDayId, bookingId, ...rest } = payload;

    return this.activityRepository.create({
      tripDayId: new Types.ObjectId(tripDayId),

      bookingId: bookingId ? new Types.ObjectId(bookingId) : null,

      ...rest,

      source: payload.source ?? ActivitySource.USER,

      status: payload.status ?? ActivityStatus.PLANNED,

      isCompleted: false,

      coverMediaId: null,
    });
  }

  async findAll(ownerUserId: string, tripDayId: string) {
    await this.tripDayService.ensureDayOwner(tripDayId, ownerUserId);

    return this.activityRepository.findAllByTripDay(tripDayId);
  }

  async update(ownerUserId: string, id: string, payload: UpdateActivityInput) {
    const activity = await this.activityRepository.findById(id);

    if (!activity) {
      throw new NotFoundException('Activity not found');
    }

    await this.tripDayService.ensureDayOwner(
      activity.tripDayId.toString(),
      ownerUserId,
    );

    return this.activityRepository.updateById(id, payload);
  }

  async delete(ownerUserId: string, id: string) {
    const activity = await this.activityRepository.findById(id);

    if (!activity) {
      throw new NotFoundException('Activity not found');
    }

    await this.tripDayService.ensureDayOwner(
      activity.tripDayId.toString(),
      ownerUserId,
    );

    return this.activityRepository.softDeleteById(id);
  }
}
