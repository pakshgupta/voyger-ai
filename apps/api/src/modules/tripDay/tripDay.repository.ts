import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { TripDay, TripDayDocument } from 'src/models/day/tripDay.model';
import { BaseRepository } from '../../common/database/base.repository';

@Injectable()
export class TripDayRepository extends BaseRepository<TripDay> {
  constructor(
    @InjectModel('TripDay')
    private readonly tripDayModel: Model<TripDayDocument>,
  ) {
    super(tripDayModel);
  }

  findAllByStay(stayId: string) {
    return this.tripDayModel
      .find({
        stayId,
        isDeleted: false,
      })
      .sort({
        sortOrder: 1,
      })
      .exec();
  }

  findByStayAndDayNumber(stayId: string, dayNumber: number) {
    return this.tripDayModel.findOne({
      stayId,
      dayNumber,
      isDeleted: false,
    });
  }
}
