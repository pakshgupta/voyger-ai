import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import type { Media } from '../../models/media/media.model';
import { MemoryImportance } from '../../models/memory/memory.enums';
import { TripAccessService } from '../trip/trip-access.service';
import { TripRepository } from '../trip/trip.repository';
import { MemoryRepository } from './memory.repository';
import { CreateMemoryInput } from './schema/create-memory.schema';
import { UpdateMemoryInput } from './schema/update-memory.schema';

@Injectable()
export class MemoryService {
  constructor(
    private readonly memoryRepository: MemoryRepository,
    private readonly tripRepository: TripRepository,
    private readonly tripAccess: TripAccessService,
    @InjectModel('Media') private readonly mediaModel: Model<Media>,
  ) {}

  /** A photo can only be attached by the traveler who uploaded it. */
  private async ensureMedia(userId: string, mediaId: string) {
    const owned = await this.mediaModel.exists({
      _id: mediaId,
      userId,
      isDeleted: false,
    });

    if (!owned) throw new NotFoundException('Photo not found');
  }

  private async ensurePlan(activityId: string, tripId: string | null) {
    if (
      !tripId ||
      !(await this.tripAccess.activityOnTrip(activityId, tripId))
    ) {
      throw new BadRequestException('That place is not part of this trip');
    }
  }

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

    if (payload.mediaId) await this.ensureMedia(userId, payload.mediaId);
    if (payload.activityId) {
      await this.ensurePlan(payload.activityId, payload.tripId ?? null);
    }

    const { tripId, mediaId, activityId, ...rest } = payload;

    return this.memoryRepository.create({
      userId: new Types.ObjectId(userId),

      tripId: tripId ? new Types.ObjectId(tripId) : null,

      mediaId: mediaId ? new Types.ObjectId(mediaId) : null,

      activityId: activityId ? new Types.ObjectId(activityId) : null,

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
    const memory = await this.findById(userId, id);

    if (payload.mediaId) await this.ensureMedia(userId, payload.mediaId);
    if (payload.activityId) {
      await this.ensurePlan(
        payload.activityId,
        memory.tripId ? memory.tripId.toString() : null,
      );
    }

    const { mediaId, activityId, ...rest } = payload;

    return this.memoryRepository.updateById(id, {
      ...rest,
      ...(mediaId !== undefined && {
        mediaId: mediaId ? new Types.ObjectId(mediaId) : null,
      }),
      ...(activityId !== undefined && {
        activityId: activityId ? new Types.ObjectId(activityId) : null,
      }),
    });
  }

  async delete(userId: string, id: string) {
    await this.findById(userId, id);

    return this.memoryRepository.softDeleteById(id);
  }
}
