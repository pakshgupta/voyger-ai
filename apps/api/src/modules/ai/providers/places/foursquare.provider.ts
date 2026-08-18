/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

import {
  PlaceSearchRequest,
  PlaceSearchResponse,
  PlacesProvider,
} from './places-provider.interface';

@Injectable()
export class FoursquareProvider implements PlacesProvider {
  private readonly client: AxiosInstance;

  private readonly apiKey: string;

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.getOrThrow<string>('FOURSQUARE_API_KEY');
    this.client = axios.create({
      baseURL: 'https://places-api.foursquare.com',
      timeout: 8000,
    });
  }

  async search(request: PlaceSearchRequest): Promise<PlaceSearchResponse> {
    try {
      const params: Record<string, string | number | boolean> = {
        query: request.query,

        limit: request.maxResults ?? 10,
      };

      if (request.latitude !== undefined && request.longitude !== undefined) {
        params.ll = `${request.latitude},${request.longitude}`;

        params.radius = request.radius ?? 5000;
      }

      if (request.openNow !== undefined) {
        params.open_now = request.openNow;
      }

      const response = await this.client.get('/places/search', {
        params,

        headers: {
          Authorization: `Bearer ${this.apiKey}`,

          'X-Places-Api-Version': '2025-06-17',

          Accept: 'application/json',
        },
      });

      return {
        provider: 'foursquare',

        places: (response.data.results ?? []).map((place: any) => ({
          id: place.fsq_id,
          name: place.name ?? 'Unknown place',
          formattedAddress: place.location?.formatted_address,
          latitude: place.geocodes?.main?.latitude,
          longitude: place.geocodes?.main?.longitude,
          rating: place.rating,
          userRatingCount: place.stats?.total_ratings,
          types: place.categories?.map((category: any) => category.name),
          source: 'foursquare',
          raw: place,
        })),
      };
    } catch {
      throw new ServiceUnavailableException('Foursquare provider failed.');
    }
  }
}
