import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { Media, MediaDocument } from 'src/models/media/media.model';
import { BaseRepository } from '../../common/database/base.repository';

@Injectable()
export class MediaRepository extends BaseRepository<Media> {
  constructor(
    @InjectModel('Media')
    private readonly mediaModel: Model<MediaDocument>,
  ) {
    super(mediaModel);
  }

  findAllByUser(userId: string) {
    return this.mediaModel
      .find({
        userId,
        isDeleted: false,
      })
      .sort({
        createdAt: -1,
      })
      .exec();
  }

  findByTrip(tripId: string) {
    return this.mediaModel
      .find({
        tripId,
        isDeleted: false,
      })
      .sort({
        createdAt: -1,
      })
      .exec();
  }

  findByTraveler(travelerId: string) {
    return this.mediaModel
      .find({
        uploadedByTravelerId: travelerId,
        isDeleted: false,
      })
      .sort({
        createdAt: -1,
      })
      .exec();
  }

  findByGooglePlaceId(googlePlaceId: string) {
    return this.mediaModel
      .find({
        googlePlaceId,
        isDeleted: false,
      })
      .sort({
        createdAt: -1,
      })
      .exec();
  }

  softDeleteById(id: string) {
    return this.mediaModel.findByIdAndUpdate(
      id,
      {
        isDeleted: true,
        deletedAt: new Date(),
      },
      {
        new: true,
      },
    );
  }
}
