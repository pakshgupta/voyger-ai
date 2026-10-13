import { Inject, Injectable, Logger } from '@nestjs/common';

import { firstSuccessful } from '../provider-chain';
import {
  AMADEUS_HOTEL_PROVIDER,
  TRIPADVISOR_HOTEL_PROVIDER,
} from '../provider.tokens';

import {
  type HotelProvider,
  HotelSearchInput,
  HotelSearchResult,
} from './hotel-provider.interface';

/**
 * Tripadvisor listings first. Amadeus (bookable offers) is kept as a backup
 * for when working Amadeus credentials exist; its self-service test host
 * (test.api.amadeus.com) no longer resolves, so trying it first only added a
 * failed call to every search.
 */
@Injectable()
export class HotelProviderRouter implements HotelProvider {
  private readonly logger = new Logger(HotelProviderRouter.name);

  constructor(
    @Inject(TRIPADVISOR_HOTEL_PROVIDER)
    private readonly primary: HotelProvider,
    @Inject(AMADEUS_HOTEL_PROVIDER)
    private readonly fallback: HotelProvider,
  ) {}

  searchHotels(input: HotelSearchInput): Promise<HotelSearchResult> {
    return firstSuccessful(
      [this.primary, this.fallback],
      (provider) => provider.searchHotels(input),
      this.logger,
    );
  }
}
