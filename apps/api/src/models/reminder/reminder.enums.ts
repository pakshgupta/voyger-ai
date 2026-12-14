export enum ReminderType {
  CUSTOM = 'custom',
  TRAVEL = 'travel',
  ACTIVITY = 'activity',
  DOCUMENT = 'document',
  TRANSPORT = 'transport',
  WEATHER = 'weather',
  SYSTEM = 'system',
  /** The evening before a trip starts. */
  TRIP_EVE = 'trip_eve',
  /** Each trip morning: the day's plan. */
  DAILY_BRIEF = 'daily_brief',
  /** The evening after a trip ends: an invitation to reflect. */
  TRIP_REFLECTION = 'trip_reflection',
}

export enum ReminderStatus {
  SCHEDULED = 'scheduled',
  /**
   * Claimed for delivery until `leaseUntil`. If the sender dies before
   * marking it sent, the lease runs out and the sweep picks it up again.
   */
  SENDING = 'sending',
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
