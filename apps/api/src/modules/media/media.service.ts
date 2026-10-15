import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';

import { MediaRepository } from './media.repository';

import { StorageService } from 'src/common/storage/storage.service';
import { StorageUploadFile } from 'src/common/storage/storage.types';
import {
  MediaStatus,
  MediaType,
  StorageProvider,
} from 'src/models/media/media.enums';
import { TripAccessService } from '../trip/trip-access.service';
import { TripRepository } from '../trip/trip.repository';
import { UpdateMediaInput } from './schema/update-media.schema';
import { UploadMediaInput } from './schema/upload-media.schema';

/**
 * Photos and videos. Every read and write is scoped to the owner: another
 * traveler's media is "not found", whatever the id.
 */
@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    private readonly mediaRepository: MediaRepository,
    private readonly storageService: StorageService,
    private readonly tripRepository: TripRepository,
    private readonly tripAccess: TripAccessService,
  ) {}

  private async ensureTrip(userId: string, tripId: string) {
    const trip = Types.ObjectId.isValid(tripId)
      ? await this.tripRepository.findByIdAndOwner(tripId, userId)
      : null;

    if (!trip) throw new NotFoundException('Trip not found');
  }

  private async ensurePlan(activityId: string, tripId: string) {
    if (!(await this.tripAccess.activityOnTrip(activityId, tripId))) {
      throw new BadRequestException('That place is not part of this trip');
    }
  }

  async upload(
    userId: string,
    file: StorageUploadFile,
    metadata: UploadMediaInput = {},
  ) {
    if (metadata.activityId && !metadata.tripId) {
      throw new BadRequestException('A place needs its trip');
    }

    if (metadata.tripId) {
      await this.ensureTrip(userId, metadata.tripId);
      if (metadata.activityId) {
        await this.ensurePlan(metadata.activityId, metadata.tripId);
      }
    }

    const uploaded = await this.storageService.upload(
      file,
      metadata.tripId
        ? `voyager/trips/${metadata.tripId}`
        : `voyager/users/${userId}`,
    );

    const type = file.mimetype.startsWith('image/')
      ? MediaType.IMAGE
      : MediaType.VIDEO;

    return this.mediaRepository.create({
      userId: new Types.ObjectId(userId),
      uploadedByTravelerId: metadata.travelerId
        ? new Types.ObjectId(metadata.travelerId)
        : null,
      tripId: metadata.tripId ? new Types.ObjectId(metadata.tripId) : null,
      activityId: metadata.activityId
        ? new Types.ObjectId(metadata.activityId)
        : null,
      googlePlaceId: metadata.googlePlaceId ?? null,
      caption: metadata.caption ?? null,
      // A clock set in the future isn't a capture time.
      takenAt:
        metadata.takenAt && metadata.takenAt.getTime() <= Date.now()
          ? metadata.takenAt
          : null,
      width: uploaded.width,
      height: uploaded.height,
      type,
      mimeType: uploaded.mimeType,
      status: MediaStatus.UPLOADED,
      storageProvider: StorageProvider.CLOUDINARY,
      storageKey: uploaded.storageKey,
      secureUrl: uploaded.secureUrl,
      processingVersion: 1,
    });
  }

  findAll(userId: string) {
    return this.mediaRepository.findAllByUser(userId);
  }

  /** A trip's photos, oldest first, for the owner. */
  async findByTrip(userId: string, tripId: string) {
    await this.ensureTrip(userId, tripId);
    return this.mediaRepository.findByTripForUser(tripId, userId);
  }

  async findById(userId: string, id: string) {
    const media = Types.ObjectId.isValid(id)
      ? await this.mediaRepository.findOne({
          _id: id,
          userId,
          isDeleted: false,
        })
      : null;

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    return media;
  }

  async update(userId: string, id: string, payload: UpdateMediaInput) {
    const media = await this.findById(userId, id);

    if (payload.activityId) {
      if (!media.tripId) {
        throw new BadRequestException('This photo is not part of a trip');
      }
      await this.ensurePlan(payload.activityId, media.tripId.toString());
    }

    return this.mediaRepository.updateById(id, {
      ...(payload.caption !== undefined && { caption: payload.caption }),
      ...(payload.takenAt !== undefined && { takenAt: payload.takenAt }),
      ...(payload.activityId !== undefined && {
        activityId: payload.activityId
          ? new Types.ObjectId(payload.activityId)
          : null,
      }),
    });
  }

  async delete(userId: string, id: string) {
    const media = await this.findById(userId, id);

    try {
      await this.storageService.delete(media.storageKey);
    } catch (error) {
      // The record goes either way; a stray file is cleaned up later.
      this.logger.warn(`Storage delete failed for ${id}: ${String(error)}`);
    }

    return this.mediaRepository.softDeleteById(id);
  }
}
