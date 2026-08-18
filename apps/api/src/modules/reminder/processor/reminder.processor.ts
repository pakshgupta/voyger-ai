/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { Processor } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Job } from 'bullmq';

import {
  BaseQueueProcessor,
  QueueNames,
  ReminderJobs,
} from '../../../common/queue';

import {
  NotificationCategory,
  NotificationPriority,
} from '../../../models/notification/notification.enums';

import { ReminderStatus } from '../../../models/reminder/reminder.enums';

import { NotificationService } from '../../notification/notification.service';
import { ReminderJobDto } from '../dto/reminder-job.dto';
import { ReminderRepository } from '../reminder.repository';

@Injectable()
// eslint-disable-next-line @typescript-eslint/no-unsafe-call
@Processor(QueueNames.REMINDER)
export class ReminderProcessor extends BaseQueueProcessor {
  constructor(
    private readonly reminderRepository: ReminderRepository,

    private readonly notificationService: NotificationService,
  ) {
    super();
  }

  async process(job: Job<ReminderJobDto>) {
    switch (job.name as ReminderJobs) {
      case ReminderJobs.SEND_REMINDER:
        return this.sendReminder(job);

      default:
        throw new Error(`Unknown reminder job: ${job.name}`);
    }
  }

  private async sendReminder(job: Job<ReminderJobDto>) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const { reminderId, userId, tripId, event, description } = job.data;

    const reminder = await this.reminderRepository.findById(reminderId);

    if (!reminder) {
      return;
    }

    if (reminder.status !== ReminderStatus.SCHEDULED) {
      return;
    }

    if (!tripId) {
      return;
    }

    await this.notificationService.create({
      userId,
      tripId,
      reminderId,
      category: NotificationCategory.REMINDER,
      priority: NotificationPriority.HIGH,
      title: event,
      message: description ?? 'Reminder notification',
    });

    await this.reminderRepository.updateById(reminderId, {
      status: ReminderStatus.SENT,
    });
  }
}
