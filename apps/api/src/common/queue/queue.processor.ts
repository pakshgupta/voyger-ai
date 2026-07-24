import { OnWorkerEvent, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';

export abstract class BaseQueueProcessor extends WorkerHost {
  abstract process(job: Job<unknown>): Promise<unknown>;

  @OnWorkerEvent('completed')
  onCompleted(job: Job) {
    console.log(`[Queue] Job ${job.name} (${job.id}) completed`);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job | undefined, error: Error) {
    console.error(`[Queue] Job ${job?.name} (${job?.id}) failed`, error);
  }

  @OnWorkerEvent('active')
  onActive(job: Job) {
    console.log(`[Queue] Processing ${job.name}`);
  }
}
