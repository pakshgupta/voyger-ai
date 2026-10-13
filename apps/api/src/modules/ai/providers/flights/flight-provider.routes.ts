import { Inject, Injectable } from '@nestjs/common';

import {
  AMADEUS_FLIGHT_PROVIDER,
  AVIATIONSTACK_FLIGHT_PROVIDER,
} from '../provider.tokens';

import {
  type FlightProvider,
  FlightSearchRequest,
  FlightSearchResponse,
} from './flight-provider.interface';

@Injectable()
export class FlightProviderRouter implements FlightProvider {
  constructor(
    @Inject(AVIATIONSTACK_FLIGHT_PROVIDER)
    private readonly primary: FlightProvider,

    @Inject(AMADEUS_FLIGHT_PROVIDER)
    private readonly fallback: FlightProvider,
  ) {}

  async search(request: FlightSearchRequest): Promise<FlightSearchResponse> {
    try {
      return await this.primary.search(request);
    } catch {
      return this.fallback.search(request);
    }
  }
}
