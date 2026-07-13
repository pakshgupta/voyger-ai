import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Trip, TripDocument } from 'src/models/trip/trip.model';

@Injectable()
export class TripRepository {
  constructor(
    @InjectModel('Trip')
    private readonly tripModel: Model<TripDocument>,
  ) {}

  async create(data: Partial<Trip>) {
    return this.tripModel.create(data);
  }

  async findById(id: string) {
    return this.tripModel.findById(id).exec();
  }

  async findAllByUser(userId: string) {
    return this.tripModel
      .find({ ownerUserId: userId, isDeleted: false })
      .sort({ createdAt: -1 })
      .exec();
  }

  async updateById(id: string, data: Partial<Trip>) {
    return this.tripModel.findByIdAndUpdate(id, data, { new: true }).exec();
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
