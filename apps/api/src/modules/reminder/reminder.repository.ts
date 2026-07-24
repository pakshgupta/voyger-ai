import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { BaseRepository } from '../../common/database/base.repository';

import {
  Reminder,
  ReminderDocument,
} from '../../models/reminder/reminder.model';

import { ReminderStatus } from '../../models/reminder/reminder.enums';

@Injectable()
export class ReminderRepository extends BaseRepository<Reminder> {
  constructor(
    @InjectModel('Reminder')
    private readonly reminderModel: Model<ReminderDocument>,
  ) {
    super(reminderModel);
  }

  findAllByUser(userId: string) {
    return this.reminderModel
      .find({
        userId,
        isDeleted: false,
      })
      .sort({
        triggerAt: 1,
      })
      .exec();
  }

  findByIdAndUser(id: string, userId: string) {
    return this.reminderModel
      .findOne({
        _id: id,
        userId,
        isDeleted: false,
      })
      .exec();
  }

  findUpcoming(userId: string) {
    return this.reminderModel
      .find({
        userId,
        status: ReminderStatus.SCHEDULED,
        triggerAt: {
          $gte: new Date(),
        },
        isDeleted: false,
      })
      .sort({
        triggerAt: 1,
      })
      .exec();
  }

  findPendingJobs() {
    return this.reminderModel
      .find({
        status: ReminderStatus.SCHEDULED,
        triggerAt: {
          $lte: new Date(),
        },
        isDeleted: false,
      })
      .exec();
  }
}
