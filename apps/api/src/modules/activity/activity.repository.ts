import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Activity, ActivityDocument } from 'src/models/activity/activity.model';
import { BaseRepository } from '../../common/database/base.repository';

@Injectable()
export class ActivityRepository extends BaseRepository<Activity> {
  constructor(
    @InjectModel('Activity')
    private readonly activityModel: Model<ActivityDocument>,
  ) {
    super(activityModel);
  }

  findAllByTripDay(tripDayId: string) {
    return this.activityModel
      .find({
        tripDayId,
        isDeleted: false,
      })
      .sort({
        sortOrder: 1,
      })
      .exec();
  }

  findByTripDayAndSortOrder(tripDayId: string, sortOrder: number) {
    return this.activityModel.findOne({
      tripDayId,
      sortOrder,
      isDeleted: false,
    });
  }
}
