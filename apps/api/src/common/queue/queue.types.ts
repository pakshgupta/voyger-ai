export interface QueueJobOptions {
  delay?: number;
  attempts?: number;
  priority?: number;
  jobId?: string;
  removeOnComplete?: number | boolean;
  removeOnFail?: number | boolean;
  backoff?:
    | number
    | {
        type: 'fixed' | 'exponential';
        delay: number;
      };
}
