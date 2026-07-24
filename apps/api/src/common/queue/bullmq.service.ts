/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { QueueNames } from './queue.constants';
import { QueueJobOptions } from './queue.types';

@Injectable()
export class BullMQService {
  constructor(
    @InjectQueue(QueueNames.REMINDER)
    private readonly reminderQueue: Queue,
    @InjectQueue(QueueNames.EMAIL)
    private readonly emailQueue: Queue,
    @InjectQueue(QueueNames.AI)
    private readonly aiQueue: Queue,
    @InjectQueue(QueueNames.MEDIA)
    private readonly mediaQueue: Queue,
    @InjectQueue(QueueNames.WEATHER)
    private readonly weatherQueue: Queue,
    @InjectQueue(QueueNames.NOTIFICATION)
    private readonly notificationQueue: Queue,
  ) {}

  private getQueue(queue: QueueNames): Queue {
    switch (queue) {
      case QueueNames.REMINDER:
        return this.reminderQueue;
      case QueueNames.EMAIL:
        return this.emailQueue;
      case QueueNames.AI:
        return this.aiQueue;
      case QueueNames.MEDIA:
        return this.mediaQueue;
      case QueueNames.WEATHER:
        return this.weatherQueue;
      case QueueNames.NOTIFICATION:
        return this.notificationQueue;
      default:
        // eslint-disable-next-line @typescript-eslint/restrict-template-expressions
        throw new Error(`Unknown queue: ${queue}`);
    }
  }
  add(
    queue: QueueNames,
    job: string,
    payload: unknown,
    options?: QueueJobOptions,
  ) {
    return this.getQueue(queue).add(job, payload, {
      delay: options?.delay,
      attempts: options?.attempts ?? 3,
      priority: options?.priority,
      jobId: options?.jobId,
      backoff: options?.backoff,
      removeOnComplete: options?.removeOnComplete ?? 100,
      removeOnFail: options?.removeOnFail ?? 500,
    });
  }

  async getJob(queue: QueueNames, jobId: string) {
    return await this.getQueue(queue).getJob(jobId);
  }

  async removeJob(queue: QueueNames, jobId: string) {
    const job = await this.getJob(queue, jobId);

    if (!job) {
      return;
    }

    await job.remove();
  }

  async rescheduleJob<T>(
    queue: QueueNames,
    oldJobId: string,
    newJobName: string,
    payload: T,
    delay: number,
  ) {
    await this.removeJob(queue, oldJobId);
    return this.add(queue, newJobName, payload, {
      delay,
      jobId: oldJobId,
    });
  }
}
