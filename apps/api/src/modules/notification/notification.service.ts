import { Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';

import { NotificationStatus } from '../../models/notification/notification.enums';

import { NotificationRepository } from './notification.repository';

import { CreateNotificationInput } from './schema/create-notification.schema';
import { UpdateNotificationInput } from './schema/update-notification.schema';

@Injectable()
export class NotificationService {
  constructor(
    private readonly notificationRepository: NotificationRepository,
  ) {}

  /**
   * Creates a notification. One with a reminderId is created at most once per
   * reminder, so delivery can be retried safely.
   */
  async create(payload: CreateNotificationInput) {
    const { userId, reminderId, tripId, action, ...rest } = payload;

    if (reminderId) {
      return this.notificationRepository.createOnceForReminder({
        userId: new Types.ObjectId(userId),
        reminderId: new Types.ObjectId(reminderId),
        tripId: tripId ? new Types.ObjectId(tripId) : null,
        action: action
          ? {
              ...action,
              targetId: action.targetId
                ? new Types.ObjectId(action.targetId)
                : null,
            }
          : null,
        ...rest,
      });
    }

    return this.notificationRepository.create({
      userId: new Types.ObjectId(userId),
      reminderId: null,
      tripId: tripId ? new Types.ObjectId(tripId) : null,
      action: action
        ? {
            ...action,
            targetId: action.targetId
              ? new Types.ObjectId(action.targetId)
              : null,
          }
        : null,

      ...rest,
    });
  }

  async findAll(userId: string) {
    return this.notificationRepository.findAllByUser(userId);
  }

  async findUnread(userId: string) {
    return this.notificationRepository.findUnreadByUser(userId);
  }

  async getUnreadCount(userId: string) {
    const count = await this.notificationRepository.getUnreadCount(userId);

    return {
      unread: count,
    };
  }

  async findById(userId: string, id: string) {
    const notification = await this.notificationRepository.findByIdAndUser(
      id,
      userId,
    );

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    return notification;
  }

  async update(userId: string, id: string, payload: UpdateNotificationInput) {
    await this.findById(userId, id);

    const { action, ...rest } = payload;

    return this.notificationRepository.updateById(id, {
      ...rest,

      ...(action !== undefined && {
        action: action
          ? {
              ...action,

              targetId: action.targetId
                ? new Types.ObjectId(action.targetId)
                : null,
            }
          : null,
      }),
    });
  }

  async markAsRead(userId: string, id: string) {
    await this.findById(userId, id);

    return this.notificationRepository.updateById(id, {
      status: NotificationStatus.READ,

      readAt: new Date(),
    });
  }

  async markAllAsRead(userId: string) {
    await this.notificationRepository.markAllAsRead(userId);

    return {
      success: true,
    };
  }

  async archive(userId: string, id: string) {
    await this.findById(userId, id);

    return this.notificationRepository.updateById(id, {
      status: NotificationStatus.ARCHIVED,
    });
  }

  async delete(userId: string, id: string) {
    await this.findById(userId, id);

    return this.notificationRepository.softDeleteById(id);
  }
}
