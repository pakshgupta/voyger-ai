import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  HotelOffer,
  HotelProvider,
  HotelSearchInput,
  HotelSearchResult,
} from './hotel-provider.interface';

interface AmadeusTokenResponse {
  access_token: string;
  expires_in: number;
}

interface AmadeusHotel {
  hotelId: string;
  name: string;

  geoCode?: {
    latitude?: number;
    longitude?: number;
  };

  address?: {
    cityName?: string;
    countryCode?: string;
  };

  rating?: string;
}

interface AmadeusHotelOffer {
  id: string;

  hotel?: {
    hotelId?: string;
    name?: string;

    geoCode?: {
      latitude?: number;
      longitude?: number;
    };

    address?: {
      cityName?: string;
      countryCode?: string;
    };

    rating?: string;
  };

  checkInDate?: string;
  checkOutDate?: string;

  room?: {
    type?: string;

    description?: {
      text?: string;
    };
  };

  price?: {
    currency?: string;
    total?: string;
    base?: string;
  };
}

interface AmadeusResponse<T> {
  data?: T;
  errors?: Array<{
    code?: string;
    title?: string;
    detail?: string;
  }>;
}

@Injectable()
export class AmadeusHotelProvider implements HotelProvider {
  private readonly baseUrl: string;
  private accessToken?: string;
  private tokenExpiresAt = 0;

  constructor(private readonly configService: ConfigService) {
    this.baseUrl =
      this.configService.get<string>('AMADEUS_BASE_URL') ??
      'https://test.api.amadeus.com';
  }

  async searchHotels(input: HotelSearchInput): Promise<HotelSearchResult> {
    this.validateInput(input);

    const token = await this.getAccessToken();

    const hotelList = await this.getHotelList(token, input);

    if (hotelList.length === 0) {
      return {
        provider: 'amadeus',
        hotels: [],
      };
    }

    const hotels = await this.getHotelOffers(token, hotelList, input);

    return {
      provider: 'amadeus',
      hotels,
    };
  }

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiresAt) {
      return this.accessToken;
    }

    const clientId = this.configService.get<string>('AMADEUS_CLIENT_ID');

    const clientSecret = this.configService.get<string>(
      'AMADEUS_CLIENT_SECRET',
    );

    if (!clientId || !clientSecret) {
      throw new InternalServerErrorException(
        'Amadeus hotel API credentials are not configured',
      );
    }

    const response = await fetch(`${this.baseUrl}/v1/security/oauth2/token`, {
      method: 'POST',

      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },

      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: clientId,
        client_secret: clientSecret,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();

      throw new InternalServerErrorException(
        `Amadeus authentication failed: ${errorText}`,
      );
    }

    const data = (await response.json()) as AmadeusTokenResponse;

    this.accessToken = data.access_token;

    this.tokenExpiresAt = Date.now() + (data.expires_in - 60) * 1000;

    return this.accessToken;
  }

  private async getHotelList(
    token: string,
    input: HotelSearchInput,
  ): Promise<AmadeusHotel[]> {
    const params = new URLSearchParams();

    if (input.cityCode) {
      params.set('cityCode', input.cityCode);
    }

    if (input.latitude !== undefined && input.longitude !== undefined) {
      params.set('latitude', input.latitude.toString());

      params.set('longitude', input.longitude.toString());
    }

    if (input.radius !== undefined) {
      params.set('radius', input.radius.toString());
    }

    if (input.radiusUnit) {
      params.set('radiusUnit', input.radiusUnit);
    }

    if (input.ratings?.length) {
      params.set('ratings', input.ratings.join(','));
    }

    if (input.amenities?.length) {
      params.set('amenities', input.amenities.join(','));
    }

    const response = await fetch(
      `${this.baseUrl}/v1/reference-data/locations/hotels/by-city?${params.toString()}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (!response.ok) {
      const errorText = await response.text();

      throw new InternalServerErrorException(
        `Amadeus hotel list request failed: ${errorText}`,
      );
    }

    const result = (await response.json()) as AmadeusResponse<AmadeusHotel[]>;

    return (result.data ?? []).slice(0, input.maxResults ?? 10);
  }

  private async getHotelOffers(
    token: string,
    hotels: AmadeusHotel[],
    input: HotelSearchInput,
  ): Promise<HotelOffer[]> {
    const hotelIds = input.hotelIds?.length
      ? input.hotelIds
      : hotels.map((hotel) => hotel.hotelId).slice(0, input.maxResults ?? 10);

    if (!hotelIds.length) {
      return [];
    }

    const params = new URLSearchParams();

    params.set('hotelIds', hotelIds.join(','));

    params.set('adults', String(input.adults ?? 1));

    params.set('roomQuantity', String(input.roomQuantity ?? 1));

    params.set('checkInDate', input.checkInDate);

    params.set('checkOutDate', input.checkOutDate);

    const response = await fetch(
      `${this.baseUrl}/v3/shopping/hotel-offers?${params.toString()}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (!response.ok) {
      const errorText = await response.text();

      throw new InternalServerErrorException(
        `Amadeus hotel offers request failed: ${errorText}`,
      );
    }

    const result = (await response.json()) as AmadeusResponse<
      AmadeusHotelOffer[]
    >;

    return (result.data ?? []).map((offer) => this.mapHotelOffer(offer, input));
  }

  private mapHotelOffer(
    offer: AmadeusHotelOffer,
    input: HotelSearchInput,
  ): HotelOffer {
    return {
      hotelId: offer.hotel?.hotelId ?? '',

      name: offer.hotel?.name ?? 'Unknown hotel',

      latitude: offer.hotel?.geoCode?.latitude,

      longitude: offer.hotel?.geoCode?.longitude,

      address: {
        city: offer.hotel?.address?.cityName,

        countryCode: offer.hotel?.address?.countryCode,
      },

      rating: offer.hotel?.rating,

      offerId: offer.id,

      room: {
        type: offer.room?.type,

        description: offer.room?.description?.text,
      },

      price: {
        currency: offer.price?.currency ?? 'EUR',

        total: offer.price?.total ?? '0',

        base: offer.price?.base,
      },

      checkInDate: offer.checkInDate ?? input.checkInDate,

      checkOutDate: offer.checkOutDate ?? input.checkOutDate,
    };
  }

  private validateInput(input: HotelSearchInput): void {
    const hasCity = Boolean(input.cityCode);

    const hasCoordinates =
      input.latitude !== undefined && input.longitude !== undefined;

    if (!hasCity && !hasCoordinates) {
      throw new BadRequestException(
        'Hotel search requires either cityCode or latitude/longitude',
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
