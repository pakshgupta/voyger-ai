import {
  BadRequestException,
  ForbiddenException,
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
import type { Media } from 'src/models/media/media.model';
import { TripAccessService } from '../trip/trip-access.service';
import { UpdateMediaInput } from './schema/update-media.schema';
import { UploadMediaInput } from './schema/upload-media.schema';

/**
 * Photos and videos. Your own media is yours alone; a trip's photos are shared
 * with everyone on the trip (the owner and friends who joined). Anyone there
 * can say where a photo was taken; only who added it can caption it, and they
 * or the trip's owner can delete it. Anyone else gets "not found".
 */
@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    private readonly mediaRepository: MediaRepository,
    private readonly storageService: StorageService,
    private readonly tripAccess: TripAccessService,
  ) {}

  private async ensureTrip(userId: string, tripId: string) {
    const role = await this.tripAccess.roleOn(userId, tripId);
    if (!role) throw new NotFoundException('Trip not found');
    return role;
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

    let travelerId = metadata.travelerId ?? null;
    if (metadata.tripId) {
      const role = await this.ensureTrip(userId, metadata.tripId);
      // Credited to the uploader's place on the trip, never someone else's.
      travelerId = role.travelerId ? String(role.travelerId) : null;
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
      uploadedByTravelerId: travelerId ? new Types.ObjectId(travelerId) : null,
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

  /**
   * Everyone's photos from a trip, oldest first, each with who added it and
   * whether it's yours.
   */
  async findByTrip(userId: string, tripId: string) {
    await this.ensureTrip(userId, tripId);
    const [photos, names] = await Promise.all([
      this.mediaRepository.findByTrip(tripId),
      this.tripAccess.namesOn(tripId),
    ]);

    return photos.map((photo) => {
      const by = String(photo.userId);
      return {
        ...photo.toJSON(),
        mine: by === userId,
        addedBy: names.get(by) ?? null,
      };
    });
  }

  /** A photo you added, or one from a trip you're on, with your rights on it. */
  private async access(userId: string, id: string) {
    const media = Types.ObjectId.isValid(id)
      ? await this.mediaRepository.findOne({ _id: id, isDeleted: false })
      : null;
    if (!media) throw new NotFoundException('Media not found');

    if (String(media.userId) === userId) {
      return { media, mine: true, tripOwner: false };
    }
    const role = media.tripId
      ? await this.tripAccess.roleOn(userId, String(media.tripId))
      : null;
    if (!role) throw new NotFoundException('Media not found');

    return { media, mine: false, tripOwner: role.role === 'owner' };
  }

  async findById(userId: string, id: string): Promise<Media> {
    return (await this.access(userId, id)).media;
  }

  async update(userId: string, id: string, payload: UpdateMediaInput) {
    const { media, mine } = await this.access(userId, id);

    if (
      !mine &&
      (payload.caption !== undefined || payload.takenAt !== undefined)
    ) {
      throw new ForbiddenException(
        'Only whoever added a photo can change its caption.',
      );
    }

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
    const { media, mine, tripOwner } = await this.access(userId, id);
    if (!mine && !tripOwner) {
      throw new ForbiddenException(
        "Only whoever added a photo, or the trip's owner, can delete it.",
      );
    }

    try {
      await this.storageService.delete(media.storageKey);
    } catch (error) {
      // The record goes either way; a stray file is cleaned up later.
      this.logger.warn(`Storage delete failed for ${id}: ${String(error)}`);
    }

    return this.mediaRepository.softDeleteById(id);
  }
}
