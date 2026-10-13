/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

import {
  PlaceSearchRequest,
  PlaceSearchResponse,
  PlacesProvider,
} from './places-provider.interface';
import { resolveFirstPhotos } from './google-photo';

@Injectable()
export class GooglePlacesProvider implements PlacesProvider {
  private readonly client: AxiosInstance;
  private readonly apiKey: string;

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.getOrThrow<string>('GOOGLE_MAPS_API_KEY');

    this.client = axios.create({
      baseURL: 'https://places.googleapis.com/v1',
      timeout: 8000,
    });
  }

  async search(request: PlaceSearchRequest): Promise<PlaceSearchResponse> {
    try {
      const response = await this.client.post(
        '/places:searchText',

        {
          textQuery: request.query,

          pageSize: request.maxResults ?? 10,

          ...(request.type && {
            includedType: request.type,
          }),

          ...(request.openNow !== undefined && {
            openNow: request.openNow,
          }),

          ...(request.latitude !== undefined &&
            request.longitude !== undefined && {
              locationBias: {
                circle: {
                  center: {
                    latitude: request.latitude,

                    longitude: request.longitude,
                  },

                  radius: request.radius ?? 5000,
                },
              },
            }),
        },

        {
          headers: {
            'Content-Type': 'application/json',

            'X-Goog-Api-Key': this.apiKey,

            'X-Goog-FieldMask': [
              'places.id',
              'places.displayName',
              'places.formattedAddress',
              'places.location',
              'places.rating',
              'places.userRatingCount',
              'places.priceLevel',
              'places.types',
              'places.businessStatus',
              'places.photos',
            ].join(','),
          },
        },
      );

      const places: { photos?: { name?: string }[] }[] =
        response.data.places ?? [];
      const photos = await resolveFirstPhotos(places, this.apiKey);

      return {
        provider: 'google_places',
        places: places.map((place: any, index: number) => ({
          id: place.id,
          name: place.displayName?.text ?? 'Unknown place',
          formattedAddress: place.formattedAddress,
          latitude: place.location?.latitude,
          longitude: place.location?.longitude,
          rating: place.rating,
          userRatingCount: place.userRatingCount,
          priceLevel: place.priceLevel,
          types: place.types,
          businessStatus: place.businessStatus,
          photoUrl: photos[index],
          source: 'google_places',

          raw: place,
        })),
      };
    } catch (error) {
      console.log(error);
      throw new ServiceUnavailableException('Google Places provider failed.');
    }
  }
}
