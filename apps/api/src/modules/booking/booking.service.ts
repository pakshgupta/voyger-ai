import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Types } from 'mongoose';
import { TripRepository } from '../trip/trip.repository';
import { BookingRepository } from './booking.repository';
import type { CreateBookingInput } from './schema/create-booking.schema';
import type { UpdateBookingInput } from './schema/update-booking.schema';

@Injectable()
export class BookingService {
  constructor(
    private readonly bookingRepository: BookingRepository,
    private readonly tripRepository: TripRepository,
  ) {}

  async create(userId: string, payload: CreateBookingInput) {
    const trip = await this.tripRepository.findByIdAndOwner(
      payload.tripId,
      userId,
    );

    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

    const { tripId, travelerId, activityId, tripStayId, ...rest } = payload;

    return this.bookingRepository.create({
      tripId: new Types.ObjectId(tripId),
      travelerId: travelerId ? new Types.ObjectId(travelerId) : null,
      activityId: activityId ? new Types.ObjectId(activityId) : null,
      tripStayId: tripStayId ? new Types.ObjectId(tripStayId) : null,
      ...rest,
      endAt: payload.endAt ?? null,
      providerName: payload.providerName ?? null,
      confirmationNumber: payload.confirmationNumber ?? null,
      description: payload.description ?? null,
      bookingUrl: payload.bookingUrl ?? null,
      notes: payload.notes ?? null,
    });
  }

  async findAll(userId: string, tripId: string) {
    const trip = await this.tripRepository.findByIdAndOwner(tripId, userId);

    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

    return this.bookingRepository.findAllByTrip(tripId);
  }

  async findById(userId: string, id: string) {
    const booking = await this.bookingRepository.findById(id);

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    const trip = await this.tripRepository.findByIdAndOwner(
      booking.tripId.toString(),
      userId,
    );

    if (!trip) {
      throw new NotFoundException('Booking not found');
    }

    return booking;
  }

  async update(userId: string, id: string, payload: UpdateBookingInput) {
    const booking = await this.findById(userId, id);

    const finalStartAt = payload.startAt ?? booking.startAt;

    const finalEndAt =
      payload.endAt !== undefined ? payload.endAt : booking.endAt;

    if (finalEndAt && finalEndAt < finalStartAt) {
      throw new BadRequestException(
        'End date must be greater than or equal to start date',
      );
    }

    const { travelerId, activityId, tripStayId, ...rest } = payload;

    return this.bookingRepository.updateById(id, {
      ...rest,

      ...(travelerId !== undefined && {
        travelerId: travelerId ? new Types.ObjectId(travelerId) : null,
      }),

      ...(activityId !== undefined && {
        activityId: activityId ? new Types.ObjectId(activityId) : null,
      }),

      ...(tripStayId !== undefined && {
        tripStayId: tripStayId ? new Types.ObjectId(tripStayId) : null,
      }),
    });
  }

  async delete(userId: string, id: string) {
    await this.findById(userId, id);

    return this.bookingRepository.softDeleteById(id);
  }
}
