import { Inject, Injectable } from '@nestjs/common';
import {
  type HotelProvider,
  HotelSearchInput,
  HotelSearchResult,
} from '../providers/hotels/hotel-provider.interface';
import { HOTEL_PROVIDER } from '../providers/provider.tokens';
import { AITool } from './tool.interface';
export type HotelToolInput = HotelSearchInput;

@Injectable()
export class HotelTool implements AITool<HotelToolInput, HotelSearchResult> {
  readonly definition = {
    name: 'hotels',
    description:
      'Searches real-world hotels for a destination and dates, including prices, ratings, room information, and availability.',
  };

  constructor(
    @Inject(HOTEL_PROVIDER)
    private readonly hotelProvider: HotelProvider,
  ) {}

  execute(_userId: string, input: HotelToolInput): Promise<HotelSearchResult> {
    return this.hotelProvider.searchHotels(input);
  }
}
