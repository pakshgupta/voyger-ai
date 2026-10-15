import { Inject, Injectable, Logger } from '@nestjs/common';

import { firstSuccessful } from '../provider-chain';
import {
  FOURSQUARE_PROVIDER,
  GEOAPIFY_PLACES_PROVIDER,
  TRIPADVISOR_PLACES_PROVIDER,
} from '../provider.tokens';

import {
  PlaceSearchRequest,
  PlaceSearchResponse,
  type PlacesProvider,
} from './places-provider.interface';

/** Geoapify (free, OpenStreetMap), then Foursquare, then Tripadvisor. */
@Injectable()
export class PlacesProviderRouter implements PlacesProvider {
  private readonly logger = new Logger(PlacesProviderRouter.name);

  constructor(
    @Inject(GEOAPIFY_PLACES_PROVIDER)
    private readonly primary: PlacesProvider,

    @Inject(FOURSQUARE_PROVIDER)
    private readonly fallback: PlacesProvider,

    @Inject(TRIPADVISOR_PLACES_PROVIDER)
    private readonly lastResort: PlacesProvider,
  ) {}

  search(request: PlaceSearchRequest): Promise<PlaceSearchResponse> {
    return firstSuccessful(
      [this.primary, this.fallback, this.lastResort],
      (provider) => provider.search(request),
      this.logger,
    );
  }
}
