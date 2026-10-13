export interface HotelSearchInput {
  /** IATA city code (what Amadeus searches by). */
  cityCode?: string;
  /** Plain city name (what Tripadvisor searches by); preferred when set. */
  cityName?: string;
  latitude?: number;
  longitude?: number;
  checkInDate: string;
  checkOutDate: string;
  adults?: number;
  /** ISO 4217; listing prices come back in it when the provider supports it. */
  currencyCode?: string;
  roomQuantity?: number;
  radius?: number;
  radiusUnit?: 'KM' | 'MILE';
  ratings?: number[];
  amenities?: string[];
  hotelIds?: string[];
  maxResults?: number;
}

export interface HotelOffer {
  hotelId: string;
  name: string;
  latitude?: number;
  longitude?: number;
  address?: {
    city?: string;
    countryCode?: string;
  };
  rating?: string;
  offerId?: string;
  /** Number of guest reviews, when the provider reports it. */
  reviewCount?: number;
  /** A key-free image URL, safe to send to browsers. */
  photoUrl?: string;
  /**
   * The price exactly as a listing site shows it (e.g. "$271", usually per
   * night). Not a bookable quote; use `price` for real offers.
   */
  priceDisplay?: string;
  room?: {
    type?: string;
    description?: string;
  };

  price?: {
    currency: string;
    total: string;
    base?: string;
  };

  checkInDate: string;
  checkOutDate: string;
}

export interface HotelSearchResult {
  provider: string;
  hotels: HotelOffer[];
}

export interface HotelProvider {
  searchHotels(input: HotelSearchInput): Promise<HotelSearchResult>;
}
