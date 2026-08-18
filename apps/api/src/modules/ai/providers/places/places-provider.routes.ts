import { Inject, Injectable } from '@nestjs/common';

import {
  FOURSQUARE_PROVIDER,
  GOOGLE_PLACES_PROVIDER,
} from '../provider.tokens';

import {
  PlaceSearchRequest,
  PlaceSearchResponse,
  type PlacesProvider,
} from './places-provider.interface';

@Injectable()
export class PlacesProviderRouter implements PlacesProvider {
  constructor(
    @Inject(GOOGLE_PLACES_PROVIDER)
    private readonly primary: PlacesProvider,

    @Inject(FOURSQUARE_PROVIDER)
    private readonly fallback: PlacesProvider,
  ) {}

  async search(request: PlaceSearchRequest): Promise<PlaceSearchResponse> {
    try {
      return await this.primary.search(request);
    } catch {
      return this.fallback.search(request);
    }
  }
}
