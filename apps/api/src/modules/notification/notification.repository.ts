import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { BaseRepository } from '../../common/database/base.repository';

import { NotificationStatus } from '../../models/notification/notification.enums';
import { Notification } from '../../models/notification/notification.model';

@Injectable()
export class NotificationRepository extends BaseRepository<Notification> {
  constructor(
    @InjectModel('Notification')
    private readonly notificationModel: Model<Notification>,
  ) {
    super(notificationModel);
  }

  /**
   * Inserts a reminder's notification unless it already exists, and returns
   * it either way. Two racing inserts collide on the unique index; the loser
   * reads the winner's document.
   */
  async createOnceForReminder(
    doc: Partial<Notification> & {
      reminderId: Types.ObjectId;
      userId: Types.ObjectId;
    },
  ) {
    const { reminderId, userId, ...rest } = doc;
    const filter = { reminderId, userId };

    try {
      return await this.notificationModel
        .findOneAndUpdate(
          filter,
          { $setOnInsert: rest },
          { upsert: true, new: true, setDefaultsOnInsert: true },
        )
        .exec();
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      return this.notificationModel.findOne(filter).exec();
    }
  }

  findAllByUser(userId: string) {
    return this.notificationModel
      .find({
        userId,
        isDeleted: false,
      })
      .sort({
        createdAt: -1,
      })
      .limit(50)
      .exec();
  }

  findUnreadByUser(userId: string) {
    return this.notificationModel
      .find({
        userId,
        status: NotificationStatus.UNREAD,
        isDeleted: false,
      })
      .sort({
        createdAt: -1,
      })
      .exec();
  }

  findByIdAndUser(id: string, userId: string) {
    return this.notificationModel
      .findOne({
        _id: id,
        userId,
        isDeleted: false,
      })
      .exec();
  }

  markAllAsRead(userId: string) {
    return this.notificationModel
      .updateMany(
        {
          userId,
          status: NotificationStatus.UNREAD,
          isDeleted: false,
        },
        {
          status: NotificationStatus.READ,
          readAt: new Date(),
        },
      )
      .exec();
  }

  getUnreadCount(userId: string) {
    return this.notificationModel.countDocuments({
      userId,
      status: NotificationStatus.UNREAD,
      isDeleted: false,
    });
  }
}
