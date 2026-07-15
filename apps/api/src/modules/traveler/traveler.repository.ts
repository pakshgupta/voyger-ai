import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseRepository } from 'src/common/database/base.repository';
import { Traveler, TravelerDocument } from 'src/models/traveler/traveler.model';
@Injectable()
export class TravelerRepository extends BaseRepository<Traveler> {
  constructor(
    @InjectModel('Traveler')
    private readonly travelerModel: Model<TravelerDocument>,
  ) {
    super(travelerModel);
  }

  findAllByTrip(tripId: string) {
    return this.travelerModel
      .find({ tripId, isDeleted: false })
      .sort({ createdAt: 1 })
      .exec();
  }

  findByTripAndUser(tripId: string, userId: string) {
    return this.travelerModel.findOne({
      tripId,
      userId,
      isDeleted: false,
    });
  }
}
