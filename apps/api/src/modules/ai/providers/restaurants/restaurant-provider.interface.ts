export interface RestaurantSearchInput {
  latitude?: number;
  longitude?: number;
  query?: string;
  radius?: number;
  cuisine?: string[];
  priceLevels?: number[];
  minRating?: number;
  openNow?: boolean;
  maxResults?: number;
}

export interface RestaurantOffer {
  id: string;
  name: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  rating?: number;
  reviewCount?: number;
  priceLevel?: number;
  cuisines?: string[];
  phoneNumber?: string;
  website?: string;
  googlePlaceId?: string;
  openNow?: boolean;
  /** A key-free image URL, safe to send to browsers. */
  photoUrl?: string;
  source: string;
}

export interface RestaurantSearchResult {
  provider: string;
  restaurants: RestaurantOffer[];
}

export interface RestaurantProvider {
  searchRestaurants(
    input: RestaurantSearchInput,
  ): Promise<RestaurantSearchResult>;
}
