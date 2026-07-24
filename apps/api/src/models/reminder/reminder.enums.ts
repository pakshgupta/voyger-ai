export enum ReminderType {
  CUSTOM = 'custom',
  TRAVEL = 'travel',
  ACTIVITY = 'activity',
  DOCUMENT = 'document',
  TRANSPORT = 'transport',
  WEATHER = 'weather',
  SYSTEM = 'system',
}

export enum ReminderStatus {
  SCHEDULED = 'scheduled',
  SENT = 'sent',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum ReminderTargetType {
  TRIP = 'trip',
  ACTIVITY = 'activity',
  TRAVEL_BOOKING = 'travel_booking',
  PLANNED_OPTION = 'planned_option',
  CUSTOM = 'custom',
}
