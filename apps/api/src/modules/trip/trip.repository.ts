import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseRepository } from 'src/common/database/base.repository';
import { Trip } from 'src/models/trip/trip.model';

@Injectable()
export class TripRepository extends BaseRepository<Trip> {
  constructor(
    @InjectModel('Trip')
    private readonly tripModel: Model<Trip>,
  ) {
    super(tripModel);
  }

  /** The user's own trips, and those in `memberOf` (trips they joined). */
  findAllByUser(userId: string, memberOf: Types.ObjectId[] = []) {
    return this.tripModel
      .find({
        $or: [{ ownerUserId: userId }, { _id: { $in: memberOf } }],
        isDeleted: false,
      })
      .sort({
        createdAt: -1,
      })
      .exec();
  }

  findByIdAndOwner(tripId: string, ownerUserId: string) {
    return this.tripModel.findOne({
      _id: tripId,
      ownerUserId,
      isDeleted: false,
    });
  }

  softDeleteById(id: string) {
    return this.tripModel.findByIdAndUpdate(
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
