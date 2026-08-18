import { Inject, Injectable } from '@nestjs/common';
import {
  FOURSQUARE_RESTAURANT_PROVIDER,
  GOOGLE_RESTAURANT_PROVIDER,
} from '../provider.tokens';
import type {
  RestaurantProvider,
  RestaurantSearchInput,
  RestaurantSearchResult,
} from './restaurant-provider.interface';

@Injectable()
export class RestaurantProviderRouter implements RestaurantProvider {
  constructor(
    @Inject(GOOGLE_RESTAURANT_PROVIDER)
    private readonly primary: RestaurantProvider,

    @Inject(FOURSQUARE_RESTAURANT_PROVIDER)
    private readonly fallback: RestaurantProvider,
  ) {}

  async searchRestaurants(
    input: RestaurantSearchInput,
  ): Promise<RestaurantSearchResult> {
    try {
      return await this.primary.searchRestaurants(input);
    } catch {
      return this.fallback.searchRestaurants(input);
    }
  }
}
