export interface ReminderJobDto {
  reminderId: string;
  userId: string;
  tripId?: string | null;
  event: string;
  description?: string | null;
}
