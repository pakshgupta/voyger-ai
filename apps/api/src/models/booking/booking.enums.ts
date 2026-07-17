export enum BookingType {
  FLIGHT = 'flight',
  HOTEL = 'hotel',
  TRAIN = 'train',
  BUS = 'bus',
  CAR_RENTAL = 'car_rental',
  ACTIVITY = 'activity',
  RESTAURANT = 'restaurant',
  OTHER = 'other',
}

export enum BookingStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  CANCELLED = 'cancelled',
  COMPLETED = 'completed',
}

export enum BookingSource {
  USER = 'user',
  AI = 'ai',
  IMPORT = 'import',
}
