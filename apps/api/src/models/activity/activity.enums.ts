export enum ActivityStatus {
  PLANNED = 'planned',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  SKIPPED = 'skipped',
  CANCELLED = 'cancelled',
}

export enum ActivityCategory {
  FOOD = 'food',
  CULTURE = 'culture',
  NATURE = 'nature',
  ADVENTURE = 'adventure',
  SHOPPING = 'shopping',
  TRANSPORT = 'transport',
  RELAXATION = 'relaxation',
  NIGHTLIFE = 'nightlife',
  ACCOMMODATION = 'accommodation',
  OTHER = 'other',
}

export enum ActivityType {
  RESTAURANT = 'restaurant',
  CAFE = 'cafe',
  MUSEUM = 'museum',
  TEMPLE = 'temple',
  PARK = 'park',
  BEACH = 'beach',
  HIKE = 'hike',
  SHOPPING = 'shopping',
  HOTEL_CHECKIN = 'hotel_checkin',
  HOTEL_CHECKOUT = 'hotel_checkout',
  FLIGHT = 'flight',
  TRAIN = 'train',
  BUS = 'bus',
  TAXI = 'taxi',
  WALK = 'walk',
  CUSTOM = 'custom',
}

export enum ActivitySource {
  AI = 'ai',
  USER = 'user',
  IMPORT = 'import',
  TEMPLATE = 'template',
}

/**
 * The part of the day a loose (unpinned) plan belongs to. Its time is worked
 * out from its place in the day; pinned plans keep their exact time.
 */
export enum TimeOfDay {
  MORNING = 'morning',
  AFTERNOON = 'afternoon',
  EVENING = 'evening',
  NIGHT = 'night',
}
