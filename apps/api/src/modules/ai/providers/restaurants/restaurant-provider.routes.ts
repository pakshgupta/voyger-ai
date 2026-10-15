import { Inject, Injectable, Logger } from '@nestjs/common';
import { firstSuccessful } from '../provider-chain';
import {
  FOURSQUARE_RESTAURANT_PROVIDER,
  GEOAPIFY_RESTAURANT_PROVIDER,
  TRIPADVISOR_RESTAURANT_PROVIDER,
} from '../provider.tokens';
import type {
  RestaurantProvider,
  RestaurantSearchInput,
  RestaurantSearchResult,
} from './restaurant-provider.interface';

/** Geoapify (free, OpenStreetMap), then Foursquare, then Tripadvisor. */
@Injectable()
export class RestaurantProviderRouter implements RestaurantProvider {
  private readonly logger = new Logger(RestaurantProviderRouter.name);

  constructor(
    @Inject(GEOAPIFY_RESTAURANT_PROVIDER)
    private readonly primary: RestaurantProvider,

    @Inject(FOURSQUARE_RESTAURANT_PROVIDER)
    private readonly fallback: RestaurantProvider,

    @Inject(TRIPADVISOR_RESTAURANT_PROVIDER)
    private readonly lastResort: RestaurantProvider,
  ) {}

  searchRestaurants(
    input: RestaurantSearchInput,
  ): Promise<RestaurantSearchResult> {
    return firstSuccessful(
      [this.primary, this.fallback, this.lastResort],
      (provider) => provider.searchRestaurants(input),
      this.logger,
    );
  }
}
