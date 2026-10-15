/**
 * Only ids: the reminder is read when the job runs, so edits made after it
 * was queued are what gets sent.
 */
export interface ReminderJobDto {
  reminderId: string;
  userId: string;
}
