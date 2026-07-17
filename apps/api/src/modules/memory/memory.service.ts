import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { MemoryImportance } from '../../models/memory/memory.enums';
import { TripRepository } from '../trip/trip.repository';
import { MemoryRepository } from './memory.repository';
import type { CreateMemoryInput } from './schema/create-memory.schema';
import type { UpdateMemoryInput } from './schema/update-memory.schema';

@Injectable()
export class MemoryService {
  constructor(
    private readonly memoryRepository: MemoryRepository,
    private readonly tripRepository: TripRepository,
  ) {}

  async create(userId: string, payload: CreateMemoryInput) {
    if (payload.tripId) {
      const trip = await this.tripRepository.findByIdAndOwner(
        payload.tripId,
        userId,
      );

      if (!trip) {
        throw new ForbiddenException('You do not have access to this trip');
      }
    }

    const { tripId, mediaId, ...rest } = payload;

    return this.memoryRepository.create({
      userId: new Types.ObjectId(userId),

      tripId: tripId ? new Types.ObjectId(tripId) : null,

      mediaId: mediaId ? new Types.ObjectId(mediaId) : null,

      ...rest,

      importance: payload.importance ?? MemoryImportance.MEDIUM,

      confidence: payload.confidence ?? null,

      isArchived: false,
    });
  }

  findAll(userId: string) {
    return this.memoryRepository.findAllByUser(userId);
  }

  async findById(userId: string, id: string) {
    const memory = await this.memoryRepository.findByIdAndUser(id, userId);

    if (!memory) {
      throw new NotFoundException('Memory not found');
    }

    return memory;
  }

  async findByTrip(userId: string, tripId: string) {
    const trip = await this.tripRepository.findByIdAndOwner(tripId, userId);

    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

    return this.memoryRepository.findAllByTrip(userId, tripId);
  }

  async update(userId: string, id: string, payload: UpdateMemoryInput) {
    await this.findById(userId, id);

    return this.memoryRepository.updateById(id, payload);
  }

  async delete(userId: string, id: string) {
    await this.findById(userId, id);

    return this.memoryRepository.softDeleteById(id);
  }
}
