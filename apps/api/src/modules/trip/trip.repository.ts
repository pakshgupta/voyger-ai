import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseRepository } from 'src/common/database/base.repository';
import { Trip, TripDocument } from 'src/models/trip/trip.model';

@Injectable()
export class TripRepository extends BaseRepository<Trip> {
  constructor(
    @InjectModel('Trip')
    private readonly tripModel: Model<TripDocument>,
  ) {
    super(tripModel);
  }

  async findAllByUser(userId: string) {
    return this.tripModel
      .find({ ownerUserId: userId, isDeleted: false })
      .sort({ createdAt: -1 })
      .exec();
  }

  async deleteById(id: string) {
    return this.tripModel
      .findByIdAndUpdate(
        id,
        {
          isDeleted: true,
          deletedAt: new Date(),
        },
        { new: true },
      )
      .exec();
  }
}
