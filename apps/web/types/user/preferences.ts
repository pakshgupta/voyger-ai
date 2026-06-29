export type TravelStyle =
  | "luxury"
  | "budget"
  | "backpacking"
  | "family"
  | "solo"
  | "couple"
  | "road-trip"
  | "adventure"
  | "slow-travel"
  | "photography"
  | "food";

export type AccommodationType =
  | "hotel"
  | "hostel"
  | "resort"
  | "villa"
  | "apartment";

export type TransportationPreference =
  | "flight"
  | "train"
  | "bus"
  | "car"
  | "walk";

export interface UserPreferences {
  travelStyles: TravelStyle[];

  preferredAccommodation: AccommodationType[];

  transportation: TransportationPreference[];

  preferredBudgetRange: {
    min: number;

    max: number;

    currency: string;
  };

  favoriteActivities: string[];

  favoriteCountries: string[];

  dietaryPreferences: string[];

  accessibilityRequirements: string[];

  preferredLanguage: string;

  timezone: string;
}
