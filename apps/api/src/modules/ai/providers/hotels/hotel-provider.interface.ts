export interface HotelSearchInput {
  cityCode?: string;
  latitude?: number;
  longitude?: number;
  checkInDate: string;
  checkOutDate: string;
  adults?: number;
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
