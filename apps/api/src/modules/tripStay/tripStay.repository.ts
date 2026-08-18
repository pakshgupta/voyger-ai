import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { BaseRepository } from 'src/common/database/base.repository';
import { TripStay } from 'src/models/stay/tripStay.model';

@Injectable()
export class TripStayRepository extends BaseRepository<TripStay> {
  constructor(
    @InjectModel('TripStay')
    private readonly tripStayModel: Model<TripStay>,
  ) {
    super(tripStayModel);
  }

  findAllByTrip(tripId: string) {
    return this.tripStayModel
      .find({
        tripId,
        isDeleted: false,
      })
      .sort({
        sortOrder: 1,
      })
      .exec();
  }

  findByTripAndId(tripId: string, stayId: string) {
    return this.tripStayModel.findOne({
      _id: stayId,
      tripId,
      isDeleted: false,
    });
  }
}
