export enum NotificationCategory {
  TRIP = 'trip',
  REMINDER = 'reminder',
  WEATHER = 'weather',
  PRICE = 'price',
  BOOKING = 'booking',
  MEMORY = 'memory',
  RECOMMENDATION = 'recommendation',
  SYSTEM = 'system',
}

export enum NotificationPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export enum NotificationStatus {
  UNREAD = 'unread',
  READ = 'read',
  ARCHIVED = 'archived',
}

export enum NotificationActionType {
  TRIP = 'trip',
  MEMORY = 'memory',
  RECOMMENDATION = 'recommendation',
  REMINDER = 'reminder',
  EXTERNAL = 'external',
  NONE = 'none',
}
