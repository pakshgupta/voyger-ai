import { Processor } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Job } from 'bullmq';

import {
  BaseQueueProcessor,
  QueueNames,
  ReminderJobs,
} from '../../../common/queue';

import { ReminderJobDto } from '../dto/reminder-job.dto';
import { ReminderService } from '../reminder.service';

@Injectable()
@Processor(QueueNames.REMINDER)
export class ReminderProcessor extends BaseQueueProcessor {
  constructor(private readonly reminderService: ReminderService) {
    super();
  }

  async process(job: Job<ReminderJobDto>) {
    switch (job.name as ReminderJobs) {
      case ReminderJobs.SEND_REMINDER:
        return this.reminderService.deliver(job.data.reminderId);

      default:
        throw new Error(`Unknown reminder job: ${job.name}`);
    }
  }
}
