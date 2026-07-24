export enum QueueNames {
  REMINDER = 'reminder',
  EMAIL = 'email',
  AI = 'ai',
  MEDIA = 'media',
  WEATHER = 'weather',
  NOTIFICATION = 'notification',
}

export enum ReminderJobs {
  SEND_REMINDER = 'send-reminder',
}

export enum EmailJobs {
  SEND_EMAIL = 'send-email',
}

export enum AIJobs {
  PLAN_TRIP = 'plan-trip',
  EXTRACT_MEMORY = 'extract-memory',
  GENERATE_RECOMMENDATIONS = 'generate-recommendations',
}

export enum MediaJobs {
  PROCESS_IMAGE = 'process-image',
  PROCESS_VIDEO = 'process-video',
}

export enum WeatherJobs {
  REFRESH_WEATHER = 'refresh-weather',
}

export enum NotificationJobs {
  PUSH_NOTIFICATION = 'push-notification',
}
