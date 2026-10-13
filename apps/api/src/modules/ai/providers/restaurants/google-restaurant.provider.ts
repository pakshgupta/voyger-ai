import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type {
  RestaurantOffer,
  RestaurantProvider,
  RestaurantSearchInput,
  RestaurantSearchResult,
} from './restaurant-provider.interface';
import { resolveFirstPhotos } from '../places/google-photo';

interface GooglePlace {
  id?: string;
  displayName?: {
    text?: string;
  };
  formattedAddress?: string;
  location?: {
    latitude?: number;
    longitude?: number;
  };
  rating?: number;
  userRatingCount?: number;
  priceLevel?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  googleMapsUri?: string;
  currentOpeningHours?: {
    openNow?: boolean;
  };
  types?: string[];
  photos?: { name?: string }[];
}

interface GooglePlacesResponse {
  places?: GooglePlace[];
}

@Injectable()
export class GoogleRestaurantProvider implements RestaurantProvider {
  private readonly baseUrl =
    'https://places.googleapis.com/v1/places:searchText';

  constructor(private readonly configService: ConfigService) {}

  async searchRestaurants(
    input: RestaurantSearchInput,
  ): Promise<RestaurantSearchResult> {
    this.validateInput(input);
    const apiKey = this.configService.get<string>('GOOGLE_MAPS_API_KEY');
    if (!apiKey) {
      throw new InternalServerErrorException(
        'GOOGLE_MAPS_API_KEY is not configured',
      );
    }

    const query = this.buildQuery(input);
    const body: Record<string, unknown> = {
      textQuery: query,
      languageCode: 'en',
      maxResultCount: Math.min(input.maxResults ?? 10, 20),
    };

    if (
      input.latitude !== undefined &&
      input.longitude !== undefined &&
      input.radius !== undefined
    ) {
      body.locationBias = {
        circle: {
          center: {
            latitude: input.latitude,
            longitude: input.longitude,
          },

          radius: input.radius,
        },
      };
    }

    const response = await fetch(this.baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': [
          'places.id',
          'places.displayName',
          'places.formattedAddress',
          'places.location',
          'places.rating',
          'places.userRatingCount',
          'places.priceLevel',
          'places.internationalPhoneNumber',
          'places.websiteUri',
          'places.googleMapsUri',
          'places.currentOpeningHours',
          'places.types',
          'places.photos',
        ].join(','),
      },

      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new InternalServerErrorException(
        `Google Places restaurant search failed: ${errorText}`,
      );
    }

    const result = (await response.json()) as GooglePlacesResponse;

    const places = (result.places ?? [])
      .filter((place) => this.isRestaurant(place))
      .filter((place) => this.matchesFilters(place, input));
    const photos = await resolveFirstPhotos(places, apiKey);
    const restaurants = places.map((place, index) => ({
      ...this.mapRestaurant(place),
      photoUrl: photos[index],
    }));

    return {
      provider: 'google-places',
      restaurants,
    };
  }

  private buildQuery(input: RestaurantSearchInput): string {
    const cuisine = input.cuisine?.length ? `${input.cuisine.join(' ')} ` : '';
    const query = input.query?.trim() || 'restaurants';

    return `${cuisine}${query}`;
  }

  private isRestaurant(place: GooglePlace): boolean {
    return Boolean(
      place.types?.some(
        (type) =>
          type === 'restaurant' ||
          type === 'cafe' ||
          type === 'bar' ||
          type === 'meal_takeaway' ||
          type === 'meal_delivery',
      ),
    );
  }

  private matchesFilters(
    place: GooglePlace,
    input: RestaurantSearchInput,
  ): boolean {
    if (
      input.minRating !== undefined &&
      (place.rating ?? 0) < input.minRating
    ) {
      return false;
    }

    if (input.openNow === true && place.currentOpeningHours?.openNow !== true) {
      return false;
    }

    return true;
  }

  private mapRestaurant(place: GooglePlace): RestaurantOffer {
    return {
      id: place.id ?? '',
      name: place.displayName?.text ?? 'Unknown restaurant',
      address: place.formattedAddress,
      latitude: place.location?.latitude,
      longitude: place.location?.longitude,
      rating: place.rating,
      reviewCount: place.userRatingCount,
      priceLevel: this.mapPriceLevel(place.priceLevel),
      phoneNumber: place.internationalPhoneNumber,
      website: place.websiteUri,
      googlePlaceId: place.id,
      openNow: place.currentOpeningHours?.openNow,
      source: 'google-places',
    };
  }

  private mapPriceLevel(value?: string): number | undefined {
    if (!value) {
      return undefined;
    }

    const levels: Record<string, number> = {
      PRICE_LEVEL_FREE: 0,
      PRICE_LEVEL_INEXPENSIVE: 1,
      PRICE_LEVEL_MODERATE: 2,
      PRICE_LEVEL_EXPENSIVE: 3,
      PRICE_LEVEL_VERY_EXPENSIVE: 4,
    };

    return levels[value];
  }

  private validateInput(input: RestaurantSearchInput): void {
    if (
      !input.query &&
      (input.latitude === undefined || input.longitude === undefined)
    ) {
      throw new BadRequestException(
        'Restaurant search requires either a query or coordinates',
      );
    }
  }
}
