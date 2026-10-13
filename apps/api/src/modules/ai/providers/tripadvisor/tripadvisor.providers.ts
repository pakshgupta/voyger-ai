import { BadRequestException, Injectable } from '@nestjs/common';
import {
  explicitIataCode,
  type AirportResolver,
} from '../flights/airport-resolver.interface';
import type {
  HotelProvider,
  HotelSearchInput,
  HotelSearchResult,
} from '../hotels/hotel-provider.interface';
import type {
  PlaceSearchRequest,
  PlaceSearchResponse,
  PlacesProvider,
} from '../places/places-provider.interface';
import type {
  RestaurantProvider,
  RestaurantSearchInput,
  RestaurantSearchResult,
} from '../restaurants/restaurant-provider.interface';
import { TripadvisorClient } from './tripadvisor.client';
import {
  SOURCE,
  isSponsored,
  mapAttraction,
  mapHotel,
  mapRestaurant,
  placeNameFrom,
  type TripadvisorCard,
} from './tripadvisor.mappers';

const DEFAULT_RESULTS = 10;
const MAX_RESULTS = 30;

const limit = (requested?: number) =>
  Math.min(Math.max(requested ?? DEFAULT_RESULTS, 1), MAX_RESULTS);

const isoDay = (offsetDays: number) =>
  new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10);

/**
 * Hotels from Tripadvisor. `cityCode` is read as a city *name* here (an IATA
 * code only works for the Amadeus primary). Guest and room counts are not
 * sent: the endpoint's price is the listing price Tripadvisor displays.
 */
@Injectable()
export class TripadvisorHotelProvider implements HotelProvider {
  constructor(private readonly client: TripadvisorClient) {}

  async searchHotels(input: HotelSearchInput): Promise<HotelSearchResult> {
    const place = (input.cityName ?? input.cityCode)?.trim();

    if (!place) {
      throw new BadRequestException(
        'Tripadvisor hotel search needs a city name (cityName or cityCode)',
      );
    }

    if (input.checkInDate >= input.checkOutDate) {
      throw new BadRequestException('checkOutDate must be after checkInDate');
    }

    const geo = await this.client.resolveGeo(place);
    const result = await this.client.get<{
      data?: { hotels?: TripadvisorCard[] };
    }>('/hotels/search', {
      geoId: geo.geoId,
      checkIn: input.checkInDate,
      checkOut: input.checkOutDate,
      ...(input.adults ? { adults: input.adults } : {}),
      ...(input.roomQuantity ? { rooms: input.roomQuantity } : {}),
      ...(input.currencyCode ? { currency: input.currencyCode } : {}),
    });

    const hotels = (result.data?.hotels ?? [])
      .map((card) => mapHotel(card, input))
      .filter((hotel) => hotel !== null)
      .slice(0, limit(input.maxResults));

    return { provider: SOURCE, hotels };
  }
}

/** Restaurants from Tripadvisor; paid ("Sponsored") placements are dropped. */
@Injectable()
export class TripadvisorRestaurantProvider implements RestaurantProvider {
  constructor(private readonly client: TripadvisorClient) {}

  async searchRestaurants(
    input: RestaurantSearchInput,
  ): Promise<RestaurantSearchResult> {
    // Tripadvisor searches inside a named place, so coordinates alone are not
    // enough (the router then moves on or reports the failure).
    if (!input.query?.trim()) {
      throw new BadRequestException(
        'Tripadvisor restaurant search needs a place name in query',
      );
    }

    const geo = await this.client.resolveGeo(placeNameFrom(input.query));
    const result = await this.client.get<{
      data?: { restaurants?: TripadvisorCard[] };
    }>('/restaurants/search', { geoId: geo.geoId });

    const wanted = (input.cuisine ?? []).map((c) => c.toLowerCase());

    const restaurants = (result.data?.restaurants ?? [])
      .filter((card) => !isSponsored(card))
      .map(mapRestaurant)
      .filter((r) => r !== null)
      .filter(
        (r) =>
          input.minRating === undefined || (r.rating ?? 0) >= input.minRating,
      )
      .filter(
        (r) =>
          !input.priceLevels?.length ||
          (r.priceLevel !== undefined &&
            input.priceLevels.includes(r.priceLevel)),
      )
      .filter(
        (r) =>
          wanted.length === 0 ||
          (r.cuisines ?? []).some((c) =>
            wanted.some((w) => c.toLowerCase().includes(w)),
          ),
      )
      .slice(0, limit(input.maxResults));

    return { provider: SOURCE, restaurants };
  }
}

/** Things to do (attractions, neighbourhoods, tours) from Tripadvisor. */
@Injectable()
export class TripadvisorPlacesProvider implements PlacesProvider {
  constructor(private readonly client: TripadvisorClient) {}

  async search(request: PlaceSearchRequest): Promise<PlaceSearchResponse> {
    if (!request.query?.trim()) {
      throw new BadRequestException(
        'Tripadvisor place search needs a place name in query',
      );
    }

    const geo = await this.client.resolveGeo(placeNameFrom(request.query));
    const result = await this.client.get<{
      data?: { attractions?: TripadvisorCard[] };
    }>('/attractions/search', {
      geoId: geo.geoId,
      // Required by the endpoint (it filters bookable tours); we want the
      // general list, so a short window starting tomorrow is enough.
      startDate: isoDay(1),
      endDate: isoDay(3),
    });

    const places = (result.data?.attractions ?? [])
      .filter((card) => !isSponsored(card))
      .map(mapAttraction)
      .filter((p) => p !== null)
      .slice(0, limit(request.maxResults));

    return { provider: SOURCE, places };
  }
}

/**
 * The airport a traveler means by a city name. Autocomplete returns loose
 * matches first ("London" -> East London, South Africa), so prefer entries
 * whose name starts with the city, and a city's "All Airports" code over a
 * single airport.
 */
export function pickAirport(
  items: { airportCode?: string; name?: string }[] | undefined,
  keyword: string,
): string | null {
  const city = keyword.split(',')[0].trim().toLowerCase();
  const score = (item: { name?: string }) => {
    const name = (item.name ?? '').toLowerCase();

    return (
      (name.startsWith(`${city},`) || name.startsWith(`${city} `) ? 2 : 0) +
      (name.includes('all airports') ? 1 : 0)
    );
  };

  const candidates = (items ?? []).filter((item) => item.airportCode);
  const best = [...candidates].sort((a, b) => score(b) - score(a))[0];

  return best?.airportCode ?? null;
}

/**
 * "Delhi", "Delhi (DEL)" or "DEL" -> "DEL", using Tripadvisor's airport
 * lookup. Cities without an airport of their own (e.g. Kanazawa) match
 * nothing. Never throws: a failed lookup is just "no match".
 */
@Injectable()
export class TripadvisorAirportResolver implements AirportResolver {
  private readonly cache = new Map<string, string | null>();

  constructor(private readonly client: TripadvisorClient) {}

  async resolveIataCode(text: string): Promise<string | null> {
    const explicit = explicitIataCode(text);

    if (explicit) return explicit;

    const keyword = text
      .replace(/\(.*?\)/g, '')
      .trim()
      .slice(0, 60);
    const key = keyword.toLowerCase();

    if (!keyword) return null;
    if (this.cache.has(key)) return this.cache.get(key) ?? null;

    try {
      const result = await this.client.get<{
        data?: { type?: string; airportCode?: string; name?: string }[];
      }>('/flights/auto-complete', { query: keyword });

      const code = pickAirport(result.data, keyword);

      this.cache.set(key, code);

      return code;
    } catch {
      return null;
    }
  }
}
