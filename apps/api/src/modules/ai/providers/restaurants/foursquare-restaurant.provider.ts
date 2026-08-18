import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type {
  RestaurantOffer,
  RestaurantProvider,
  RestaurantSearchInput,
  RestaurantSearchResult,
} from './restaurant-provider.interface';

interface FoursquarePlace {
  fsq_id?: string;

  name?: string;

  location?: {
    formatted_address?: string;

    latitude?: number;

    longitude?: number;
  };

  rating?: number;

  stats?: {
    total_ratings?: number;
  };

  price?: number;

  categories?: Array<{
    name?: string;
  }>;

  tel?: string;

  website?: string;
}

interface FoursquareResponse {
  results?: FoursquarePlace[];
}

@Injectable()
export class FoursquareRestaurantProvider implements RestaurantProvider {
  private readonly baseUrl = 'https://api.foursquare.com/v3/places/search';

  constructor(private readonly configService: ConfigService) {}

  async searchRestaurants(
    input: RestaurantSearchInput,
  ): Promise<RestaurantSearchResult> {
    const apiKey = this.configService.get<string>('FOURSQUARE_API_KEY');

    if (!apiKey) {
      throw new InternalServerErrorException(
        'FOURSQUARE_API_KEY is not configured',
      );
    }

    const params = new URLSearchParams();

    params.set('categories', '13065');

    params.set('limit', String(Math.min(input.maxResults ?? 10, 50)));

    if (input.query) {
      params.set('query', input.query);
    }

    if (input.latitude !== undefined && input.longitude !== undefined) {
      params.set('ll', `${input.latitude},${input.longitude}`);
    }

    if (input.radius !== undefined) {
      params.set('radius', String(input.radius));
    }

    const response = await fetch(`${this.baseUrl}?${params.toString()}`, {
      headers: {
        Accept: 'application/json',

        Authorization: apiKey,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();

      throw new InternalServerErrorException(
        `Foursquare restaurant search failed: ${errorText}`,
      );
    }

    const result = (await response.json()) as FoursquareResponse;

    return {
      provider: 'foursquare',

      restaurants: (result.results ?? [])
        .filter((place) => this.matchesFilters(place, input))
        .map((place) => this.mapRestaurant(place)),
    };
  }

  private matchesFilters(
    place: FoursquarePlace,
    input: RestaurantSearchInput,
  ): boolean {
    if (
      input.minRating !== undefined &&
      (place.rating ?? 0) < input.minRating
    ) {
      return false;
    }

    if (
      input.priceLevels?.length &&
      place.price !== undefined &&
      !input.priceLevels.includes(place.price)
    ) {
      return false;
    }

    return true;
  }

  private mapRestaurant(place: FoursquarePlace): RestaurantOffer {
    return {
      id: place.fsq_id ?? '',
      name: place.name ?? 'Unknown restaurant',
      address: place.location?.formatted_address,
      latitude: place.location?.latitude,
      longitude: place.location?.longitude,
      rating: place.rating,
      reviewCount: place.stats?.total_ratings,
      priceLevel: place.price,
      cuisines: place.categories
        ?.map((category) => category.name)
        .filter((name): name is string => Boolean(name)),
      phoneNumber: place.tel,
      website: place.website,
      source: 'foursquare',
    };
  }
}
