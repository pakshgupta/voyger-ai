import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type {
  HotelOffer,
  HotelProvider,
  HotelSearchInput,
  HotelSearchResult,
} from './hotel-provider.interface';

interface StayApiDestination {
  dest_id?: string;
  dest_type?: string;
  name?: string;
  city_name?: string;
  country?: string;
}

interface StayApiDestinationResponse {
  success?: boolean;
  data?: StayApiDestination[];
}

interface StayApiHotel {
  hotel_id?: number | string;
  hotel_name?: string;
  url?: string;
  image_url?: string;

  star_rating?: number;
  review_score?: number;
  review_count?: number;

  address?: string;
  distance_from_center?: number;

  unit_configuration_label?: string;

  min_total_price?: number;
  currency_code?: string;

  is_free_cancellable?: number;
  is_no_prepayment_block?: number;

  checkin?: string;
  checkout?: string;
}

interface StayApiSearchResponse {
  success?: boolean;

  data?: StayApiHotel[];

  pagination?: {
    rows_per_page?: number;
    current_offset?: number;
    total_count_with_filters?: number;
  };

  message?: string;
}

@Injectable()
export class StayApiHotelProvider implements HotelProvider {
  private readonly baseUrl = 'https://api.stayapi.com';

  constructor(private readonly configService: ConfigService) {}

  async searchHotels(input: HotelSearchInput): Promise<HotelSearchResult> {
    const apiKey = this.configService.get<string>('STAYAPI_KEY');

    if (!apiKey) {
      throw new InternalServerErrorException('STAYAPI_KEY is not configured');
    }

    this.validateInput(input);

    /*
     * StayAPI's Booking search endpoint
     * requires a Booking.com destination ID.
     *
     * Our public HotelSearchInput uses cityCode
     * as the location field, so we resolve that
     * city before searching.
     */
    const destinationId = await this.resolveDestination(
      apiKey,
      input.cityCode!,
    );

    const params = new URLSearchParams({
      dest_id: destinationId,
      dest_type: 'CITY',
      checkin: input.checkInDate,
      checkout: input.checkOutDate,
      adults: String(input.adults ?? 2),
      rooms: String(input.roomQuantity ?? 1),
      rows_per_page: String(Math.min(input.maxResults ?? 10, 100)),
      offset: '0',
      language: 'en-us',
    });

    const response = await fetch(
      `${this.baseUrl}/v1/booking/search?${params.toString()}`,
      {
        method: 'GET',

        headers: {
          'x-api-key': apiKey,
        },
      },
    );

    if (!response.ok) {
      const errorText = await response.text();

      throw new InternalServerErrorException(
        `StayAPI hotel search failed: ${errorText}`,
      );
    }

    const result = (await response.json()) as StayApiSearchResponse;

    return {
      provider: 'stayapi',
      hotels: (result.data ?? []).map((hotel) => this.mapHotel(hotel, input)),
    };
  }

  private async resolveDestination(
    apiKey: string,
    city: string,
  ): Promise<string> {
    const params = new URLSearchParams({
      query: city,
    });

    const response = await fetch(
      `${this.baseUrl}/v1/booking/destinations?${params.toString()}`,
      {
        method: 'GET',
        headers: {
          'x-api-key': apiKey,
        },
      },
    );

    if (!response.ok) {
      const errorText = await response.text();

      throw new InternalServerErrorException(
        `StayAPI destination lookup failed: ${errorText}`,
      );
    }

    const result = (await response.json()) as StayApiDestinationResponse;

    const destination =
      result.data?.find(
        (item) =>
          item.dest_id &&
          (item.dest_type === 'CITY' ||
            item.city_name?.toLowerCase() === city.toLowerCase()),
      ) ?? result.data?.find((item) => Boolean(item.dest_id));

    if (!destination?.dest_id) {
      throw new BadRequestException(
        `StayAPI could not find a destination for "${city}"`,
      );
    }

    return destination.dest_id;
  }

  private mapHotel(hotel: StayApiHotel, input: HotelSearchInput): HotelOffer {
    return {
      hotelId: hotel.hotel_id !== undefined ? String(hotel.hotel_id) : '',

      name: hotel.hotel_name ?? 'Unknown hotel',

      address: {
        city: undefined,
        countryCode: undefined,
      },

      rating:
        hotel.star_rating !== undefined ? String(hotel.star_rating) : undefined,

      offerId:
        hotel.hotel_id !== undefined ? String(hotel.hotel_id) : undefined,

      room: {
        type: hotel.unit_configuration_label,
      },

      price: {
        currency: hotel.currency_code ?? 'USD',

        total:
          hotel.min_total_price !== undefined
            ? String(hotel.min_total_price)
            : '0',
      },

      checkInDate: hotel.checkin ?? input.checkInDate,

      checkOutDate: hotel.checkout ?? input.checkOutDate,

      latitude: undefined,
      longitude: undefined,
    };
  }

  private validateInput(input: HotelSearchInput): void {
    if (!input.cityCode) {
      throw new BadRequestException(
        'StayAPI fallback currently requires cityCode',
      );
    }

    if (input.checkInDate >= input.checkOutDate) {
      throw new BadRequestException('checkOutDate must be after checkInDate');
    }

    if ((input.adults ?? 1) < 1) {
      throw new BadRequestException('At least one adult is required');
    }
  }
}
