import { Inject, Injectable } from '@nestjs/common';

import {
  AMADEUS_HOTEL_PROVIDER,
  STAYAPI_HOTEL_PROVIDER,
} from '../provider.tokens';

import {
  type HotelProvider,
  HotelSearchInput,
  HotelSearchResult,
} from './hotel-provider.interface';

@Injectable()
export class HotelProviderRouter implements HotelProvider {
  constructor(
    @Inject(AMADEUS_HOTEL_PROVIDER)
    private readonly primary: HotelProvider,
    @Inject(STAYAPI_HOTEL_PROVIDER)
    private readonly fallback: HotelProvider,
  ) {}

  async searchHotels(input: HotelSearchInput): Promise<HotelSearchResult> {
    try {
      return await this.primary.searchHotels(input);
    } catch {
      return this.fallback.searchHotels(input);
    }
  }
}
