import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { BaseRepository } from '../../common/database/base.repository';

import { Reminder } from '../../models/reminder/reminder.model';

import {
  ReminderStatus,
  ReminderType,
} from '../../models/reminder/reminder.enums';

@Injectable()
export class ReminderRepository extends BaseRepository<Reminder> {
  constructor(
    @InjectModel('Reminder')
    private readonly reminderModel: Model<Reminder>,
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

  /** Scheduled reminders that are due, oldest first (for the sweep). */
  findDue(now: Date, limit: number) {
    return this.reminderModel
      .find({
        status: ReminderStatus.SCHEDULED,
        triggerAt: { $lte: now },
        isDeleted: false,
      })
      .sort({ triggerAt: 1 })
      .limit(limit)
      .select('_id')
      .lean<{ _id: Types.ObjectId }[]>()
      .exec();
  }

  /**
   * Moves a due reminder from scheduled to `status` in one step and returns
   * it, or null if it was already taken (by the queue worker, the sweep, or
   * another instance). This is what makes delivery happen at most once.
   */
  claim(id: string, status: ReminderStatus) {
    return this.reminderModel
      .findOneAndUpdate(
        {
          _id: id,
          status: ReminderStatus.SCHEDULED,
          isDeleted: false,
        },
        { status },
        { new: true },
      )
      .exec();
  }

  findByTrip(tripId: string) {
    return this.reminderModel
      .find({ tripId, isDeleted: false })
      .sort({ triggerAt: 1 })
      .exec();
  }

  hasAnyForTrip(tripId: string, types: ReminderType[]) {
    return this.reminderModel.exists({
      tripId,
      type: { $in: types },
      isDeleted: false,
    });
  }
}
