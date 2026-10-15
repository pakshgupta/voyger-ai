import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { placePosition } from '../../../tripPlanning/options/trip-weather';
import type {
  PlaceResult,
  PlaceSearchRequest,
  PlaceSearchResponse,
  PlacesProvider,
} from '../places/places-provider.interface';
import type {
  RestaurantOffer,
  RestaurantProvider,
  RestaurantSearchInput,
  RestaurantSearchResult,
} from '../restaurants/restaurant-provider.interface';
import { placeNameFrom } from '../tripadvisor/tripadvisor.mappers';
import { wikidataPhotos } from './wikimedia';

/**
 * Places, restaurants and stays from OpenStreetMap through Geoapify: free up
 * to 3,000 requests a day, commercial use allowed with attribution
 * ("Powered by Geoapify", "© OpenStreetMap contributors"). No ratings; photos
 * come from Wikimedia for places linked to Wikidata.
 */

const BASE = 'https://api.geoapify.com';
const TIMEOUT_MS = 8000;
/** How far from the destination's centre to look. */
const RADIUS_M = 8000;
/** Ask for more than needed, then keep the notable ones first. */
const OVERFETCH = 4;
const MAX_LIMIT = 100;

export const GEOAPIFY_SOURCE = 'geoapify';

/** Our place types (Google-style) as Geoapify categories. */
const TYPE_CATEGORIES: Record<string, string> = {
  hostel: 'accommodation.hostel',
  guest_house: 'accommodation.guest_house',
  lodging: 'accommodation',
  hotel: 'accommodation.hotel',
  restaurant: 'catering.restaurant',
  cafe: 'catering.cafe',
  museum: 'entertainment.museum',
  park: 'leisure.park',
  tourist_attraction: 'tourism',
};

/** Things to do: sights, attractions, museums, parks, viewpoints. */
const SIGHTS =
  'tourism.sights,tourism.attraction,entertainment.museum,leisure.park,natural';
const FOOD = 'catering.restaurant,catering.cafe';

interface Feature {
  properties?: {
    name?: string;
    place_id?: string;
    lat?: number;
    lon?: number;
    formatted?: string;
    address_line2?: string;
    categories?: string[];
    datasource?: { raw?: Record<string, unknown> };
  };
}

const raw = (f: Feature, key: string) => {
  const value = f.properties?.datasource?.raw?.[key];
  return typeof value === 'string' || typeof value === 'number'
    ? String(value)
    : undefined;
};

/** Places with a Wikipedia/Wikidata link are the notable ones. */
const notability = (f: Feature) =>
  (raw(f, 'wikidata') ? 2 : 0) +
  (raw(f, 'wikipedia') ? 1 : 0) +
  (raw(f, 'website') ? 0.5 : 0);

/** "korean;indian" -> ["Korean", "Indian"] */
const cuisines = (value?: string) =>
  value
    ?.split(/[;,]/)
    .map((c) => c.trim().replace(/_/g, ' '))
    .filter(Boolean)
    .map((c) => c[0].toUpperCase() + c.slice(1));

@Injectable()
export class GeoapifyProvider implements PlacesProvider, RestaurantProvider {
  constructor(private readonly config: ConfigService) {}

  private key() {
    const key = this.config.get<string>('GEOAPIFY_API_KEY');
    if (!key) {
      throw new ServiceUnavailableException('GEOAPIFY_API_KEY is not set');
    }
    return key;
  }

  /** Where to search: given coordinates, or the place named in the query. */
  private async centre(input: {
    latitude?: number;
    longitude?: number;
    query?: string;
  }) {
    if (typeof input.latitude === 'number' && typeof input.longitude === 'number') {
      return { latitude: input.latitude, longitude: input.longitude };
    }

    const name = input.query ? placeNameFrom(input.query) : '';
    const position = name ? await placePosition(name).catch(() => null) : null;

    if (!position) {
      throw new ServiceUnavailableException(
        `Geoapify search needs a known place (got "${input.query ?? ''}")`,
      );
    }
    return position;
  }

  private async features(
    categories: string,
    centre: { latitude: number; longitude: number },
    limit: number,
    radius = RADIUS_M,
  ): Promise<Feature[]> {
    const url = new URL(`${BASE}/v2/places`);
    url.searchParams.set('categories', categories);
    url.searchParams.set(
      'filter',
      `circle:${centre.longitude},${centre.latitude},${radius}`,
    );
    url.searchParams.set('bias', `proximity:${centre.longitude},${centre.latitude}`);
    url.searchParams.set('limit', String(Math.min(MAX_LIMIT, limit * OVERFETCH)));
    url.searchParams.set('lang', 'en');
    url.searchParams.set('apiKey', this.key());

    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) {
      throw new ServiceUnavailableException(`Geoapify HTTP ${response.status}`);
    }

    const body = (await response.json()) as { features?: Feature[] };

    return (body.features ?? [])
      .filter((f) => f.properties?.name && f.properties.place_id)
      // Notable first; otherwise keep Geoapify's nearest-first order.
      .map((f, index) => ({ f, index }))
      .sort((a, b) => notability(b.f) - notability(a.f) || a.index - b.index)
      .map(({ f }) => f)
      .slice(0, limit);
  }

  async search(request: PlaceSearchRequest): Promise<PlaceSearchResponse> {
    const limit = request.maxResults ?? 12;
    const categories =
      (request.type && TYPE_CATEGORIES[request.type]) ??
      (/restaurant|food|eat|cafe|dining/i.test(request.query) ? FOOD : SIGHTS);
    const centre = await this.centre(request);
    const found = await this.features(categories, centre, limit, request.radius);
    const photos = await wikidataPhotos(found.map((f) => raw(f, 'wikidata')));

    return {
      provider: GEOAPIFY_SOURCE,
      places: found.map((f): PlaceResult => {
        const p = f.properties!;
        return {
          id: `geoapify-${p.place_id}`,
          name: p.name!,
          formattedAddress: p.address_line2 ?? p.formatted,
          latitude: p.lat,
          longitude: p.lon,
          types: (p.categories ?? []).slice(0, 3).map((c) => c.split('.').pop()!.replace(/_/g, ' ')),
          photoUrl: photos.get(raw(f, 'wikidata') ?? ''),
          source: GEOAPIFY_SOURCE,
        };
      }),
    };
  }

  async searchRestaurants(
    input: RestaurantSearchInput,
  ): Promise<RestaurantSearchResult> {
    const limit = input.maxResults ?? 12;
    const centre = await this.centre(input);
    const found = await this.features(FOOD, centre, limit, input.radius);
    const photos = await wikidataPhotos(found.map((f) => raw(f, 'wikidata')));

    return {
      provider: GEOAPIFY_SOURCE,
      restaurants: found.map((f): RestaurantOffer => {
        const p = f.properties!;
        return {
          id: `geoapify-${p.place_id}`,
          name: p.name!,
          address: p.address_line2 ?? p.formatted,
          latitude: p.lat,
          longitude: p.lon,
          cuisines: cuisines(raw(f, 'cuisine')),
          website: raw(f, 'website'),
          phoneNumber: raw(f, 'phone'),
          photoUrl: photos.get(raw(f, 'wikidata') ?? ''),
          source: GEOAPIFY_SOURCE,
        };
      }),
    };
  }

  /** Where a named venue is (for hotels listed without coordinates). */
  async geocode(
    text: string,
    near?: { latitude: number; longitude: number },
  ): Promise<{ latitude: number; longitude: number } | null> {
    const url = new URL(`${BASE}/v1/geocode/search`);
    url.searchParams.set('text', text);
    url.searchParams.set('limit', '1');
    url.searchParams.set('format', 'json');
    if (near) url.searchParams.set('bias', `proximity:${near.longitude},${near.latitude}`);
    url.searchParams.set('apiKey', this.key());

    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) return null;

    const body = (await response.json()) as {
      results?: { lat?: number; lon?: number; rank?: { confidence?: number } }[];
    };
    const best = body.results?.[0];

    // A weak match is worse than no pin.
    return best?.lat !== undefined &&
      best.lon !== undefined &&
      (best.rank?.confidence ?? 1) >= 0.5
      ? { latitude: best.lat, longitude: best.lon }
      : null;
  }
}
