import { Inject, Injectable } from '@nestjs/common';
import { RESTAURANT_PROVIDER } from '../providers/provider.tokens';
import type {
  RestaurantProvider,
  RestaurantSearchInput,
  RestaurantSearchResult,
} from '../providers/restaurants/restaurant-provider.interface';
import { AITool } from './tool.interface';
export type RestaurantToolInput = RestaurantSearchInput;

@Injectable()
export class RestaurantTool implements AITool<
  RestaurantToolInput,
  RestaurantSearchResult
> {
  readonly definition = {
    name: 'restaurants',
    description:
      'Searches real-world restaurants near a destination or location, including ratings, price levels, cuisines, opening status, contact information, and location.',
  };

  constructor(
    @Inject(RESTAURANT_PROVIDER)
    private readonly restaurantProvider: RestaurantProvider,
  ) {}

  execute(
    _userId: string,
    input: RestaurantToolInput,
  ): Promise<RestaurantSearchResult> {
    return this.restaurantProvider.searchRestaurants(input);
  }
}
