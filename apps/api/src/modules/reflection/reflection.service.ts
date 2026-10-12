import { Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { TripRepository } from '../trip/trip.repository';
import { ReflectionRepository } from './reflection.repository';
import type {
  CreateReflectionInput,
  UpdateReflectionInput,
} from './schema/reflection.schema';

/**
 * Every method is scoped to the calling user. A reflection that exists but
 * belongs to someone else is reported as not found, so ids cannot be probed.
 */
@Injectable()
export class ReflectionService {
  constructor(
    private readonly reflectionRepository: ReflectionRepository,
    private readonly tripRepository: TripRepository,
  ) {}

  async create(userId: string, input: CreateReflectionInput) {
    await this.ensureTripOwner(input.tripId, userId);

    const { tripId, ...rest } = input;

    return this.reflectionRepository.create({
      ...rest,
      userId: new Types.ObjectId(userId),
      tripId: new Types.ObjectId(tripId),
      tripDayId: null,
    });
  }

  /** Also used by the AI memory provider to read a user's reflections. */
  findByUser(userId: string) {
    return this.reflectionRepository.findByUser(userId);
  }

  async findByTrip(userId: string, tripId: string) {
    await this.ensureTripOwner(tripId, userId);

    const reflections = await this.reflectionRepository.findByTrip(tripId);

    return reflections.filter((r) => r.userId.equals(userId));
  }

  async findOwned(userId: string, id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Reflection not found.');
    }

    const reflection = await this.reflectionRepository.findById(id);

    if (
      !reflection ||
      reflection.isDeleted ||
      !reflection.userId.equals(userId)
    ) {
      throw new NotFoundException('Reflection not found.');
    }

    return reflection;
  }

  async update(userId: string, id: string, input: UpdateReflectionInput) {
    await this.findOwned(userId, id);

    const updated = await this.reflectionRepository.updateById(id, input);

    if (!updated) {
      throw new NotFoundException('Reflection not found.');
    }

    return updated;
  }

  async delete(userId: string, id: string) {
    await this.findOwned(userId, id);

    return this.reflectionRepository.softDeleteById(id);
  }

  private async ensureTripOwner(tripId: string, userId: string) {
    const trip = Types.ObjectId.isValid(tripId)
      ? await this.tripRepository.findByIdAndOwner(tripId, userId)
      : null;

    if (!trip) {
      throw new NotFoundException('Trip not found');
    }
  }
}
