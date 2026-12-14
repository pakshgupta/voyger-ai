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

  /**
   * Reminders the sweep should deliver, oldest first: scheduled and due, or
   * claimed by a sender whose lease ran out (it crashed mid-delivery).
   */
  findDue(now: Date, limit: number) {
    return this.reminderModel
      .find({
        isDeleted: false,
        triggerAt: { $lte: now },
        $or: [
          { status: ReminderStatus.SCHEDULED },
          { status: ReminderStatus.SENDING, leaseUntil: { $lte: now } },
        ],
      })
      .sort({ triggerAt: 1 })
      .limit(limit)
      .select('_id')
      .lean<{ _id: Types.ObjectId }[]>()
      .exec();
  }

  /**
   * Takes a reminder for delivery in one atomic step: scheduled, or sending
   * with an expired lease, becomes sending until `leaseUntil`. Returns null if
   * someone else holds it (the queue worker, the sweep, another instance), so
   * only one sender works on a reminder at a time.
   */
  claim(id: string, now: Date, leaseUntil: Date) {
    return this.reminderModel
      .findOneAndUpdate(
        {
          _id: id,
          isDeleted: false,
          $or: [
            { status: ReminderStatus.SCHEDULED },
            { status: ReminderStatus.SENDING, leaseUntil: { $lte: now } },
          ],
        },
        { status: ReminderStatus.SENDING, leaseUntil },
        { new: true },
      )
      .exec();
  }

  /**
   * Ends a delivery this sender claimed. Matches only while still sending,
   * so a cancel that landed meanwhile is not overwritten.
   */
  finish(id: string, status: ReminderStatus.SENT | ReminderStatus.CANCELLED) {
    return this.reminderModel
      .updateOne(
        { _id: id, status: ReminderStatus.SENDING },
        { status, leaseUntil: null },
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
