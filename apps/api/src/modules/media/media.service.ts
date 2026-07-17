import {
  ForbiddenException,
  Injectable,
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
import { TripRepository } from '../trip/trip.repository';
import type { UpdateMediaInput } from './schema/update-media.schema';
import type { UploadMediaInput } from './schema/upload-media.schema';

@Injectable()
export class MediaService {
  constructor(
    private readonly mediaRepository: MediaRepository,
    private readonly storageService: StorageService,
    private readonly tripRepository: TripRepository,
  ) {}

  async upload(
    userId: string,
    file: StorageUploadFile,
    metadata?: UploadMediaInput,
  ) {
    if (metadata?.tripId) {
      const trip = await this.tripRepository.findByIdAndOwner(
        metadata.tripId,
        userId,
      );

      if (!trip) {
        throw new ForbiddenException('You do not have access to this trip');
      }
    }

    const uploaded = await this.storageService.upload(
      file,
      metadata?.tripId
        ? `voyager/trips/${metadata.tripId}`
        : `voyager/users/${userId}`,
    );

    const type = file.mimetype.startsWith('image/')
      ? MediaType.IMAGE
      : MediaType.VIDEO;

    return this.mediaRepository.create({
      userId: new Types.ObjectId(userId),
      uploadedByTravelerId: metadata?.travelerId
        ? new Types.ObjectId(metadata.travelerId)
        : null,
      tripId: metadata?.tripId ? new Types.ObjectId(metadata.tripId) : null,
      googlePlaceId: metadata?.googlePlaceId ?? null,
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

  async delete(userId: string, id: string) {
    const media = await this.mediaRepository.findById(id);

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    if (media.userId.toString() !== userId) {
      throw new NotFoundException('Media not found');
    }

    try {
      await this.storageService.delete(media.storageKey);
    } catch (error) {
      console.error(error);
    }

    return this.mediaRepository.softDeleteById(id);
  }

  update(id: string, payload: UpdateMediaInput) {
    return this.mediaRepository.updateById(id, payload);
  }

  async findById(id: string) {
    const media = await this.mediaRepository.findById(id);

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    return media;
  }
}
