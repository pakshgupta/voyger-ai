import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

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
