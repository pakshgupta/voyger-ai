import { Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { BullMQService, QueueNames, ReminderJobs } from '../../common/queue';
import { ReminderStatus } from '../../models/reminder/reminder.enums';
import { NotificationService } from '../notification/notification.service';
import { ReminderRepository } from './reminder.repository';
import type { CreateReminderInput } from './schema/create-reminder.schema';
import type { UpdateReminderInput } from './schema/update-reminder.schema';

@Injectable()
export class ReminderService {
  constructor(
    private readonly reminderRepository: ReminderRepository,
    private readonly bullMQService: BullMQService,
    private readonly notificationService: NotificationService,
  ) {}

  async create(payload: CreateReminderInput) {
    const { userId, tripId, targetId, ...rest } = payload;

    const reminder = await this.reminderRepository.create({
      userId: new Types.ObjectId(userId),

      tripId: tripId ? new Types.ObjectId(tripId) : null,

      targetId: targetId ? new Types.ObjectId(targetId) : null,

      ...rest,
    });

    const delay = Math.max(reminder.triggerAt.getTime() - Date.now(), 0);

    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const jobId = reminder._id.toString();

    await this.bullMQService.add(
      QueueNames.REMINDER,
      ReminderJobs.SEND_REMINDER,
      {
        reminderId: reminder._id.toString(),
        userId,
        tripId,
        event: reminder.event,
        description: reminder.description,
      },
      {
        delay,
        jobId,
      },
    );

    await this.reminderRepository.updateById(reminder._id.toString(), {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      jobId,
    });

    return reminder;
  }

  async findAll(userId: string) {
    return this.reminderRepository.findAllByUser(userId);
  }

  async findUpcoming(userId: string) {
    return this.reminderRepository.findUpcoming(userId);
  }

  async findById(userId: string, id: string) {
    const reminder = await this.reminderRepository.findByIdAndUser(id, userId);

    if (!reminder) {
      throw new NotFoundException('Reminder not found');
    }

    return reminder;
  }

  async update(userId: string, id: string, payload: UpdateReminderInput) {
    const reminder = await this.findById(userId, id);

    if (payload.triggerAt && reminder.jobId) {
      const delay = Math.max(payload.triggerAt.getTime() - Date.now(), 0);

      await this.bullMQService.rescheduleJob(
        QueueNames.REMINDER,
        reminder.jobId,
        ReminderJobs.SEND_REMINDER,
        {
          reminderId: reminder._id.toString(),
          userId,
          tripId: reminder.tripId?.toString(),
          event: payload.event ?? reminder.event,
          description: payload.description ?? reminder.description,
        },

        delay,
      );
    }

    return this.reminderRepository.updateById(id, payload);
  }

  async complete(userId: string, id: string) {
    await this.findById(userId, id);

    return this.reminderRepository.updateById(id, {
      status: ReminderStatus.COMPLETED,

      completedAt: new Date(),
    });
  }

  async cancel(userId: string, id: string) {
    const reminder = await this.findById(userId, id);
    if (reminder.jobId) {
      await this.bullMQService.removeJob(QueueNames.REMINDER, reminder.jobId);
    }
    return this.reminderRepository.updateById(id, {
      status: ReminderStatus.CANCELLED,
    });
  }
  async delete(userId: string, id: string) {
    const reminder = await this.findById(userId, id);
    if (reminder.jobId) {
      await this.bullMQService.removeJob(QueueNames.REMINDER, reminder.jobId);
    }
    return this.reminderRepository.softDeleteById(id);
  }
}
