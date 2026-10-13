import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface VenueLocator {
  /** Where a named venue in a destination is, or null if not found. */
  locate(name: string, destination: string): Promise<Coordinates | null>;
}

export const VENUE_LOCATOR = Symbol('VENUE_LOCATOR');

/**
 * Finds coordinates for venues whose provider returns none (Tripadvisor
 * cards have no location), so they can be placed on the trip map. One Google
 * Places text search per venue, asking only for the location field.
 */
@Injectable()
export class GoogleVenueLocator implements VenueLocator {
  private readonly logger = new Logger(GoogleVenueLocator.name);
  private readonly cache = new Map<string, Coordinates | null>();

  constructor(private readonly config: ConfigService) {}

  async locate(name: string, destination: string): Promise<Coordinates | null> {
    const apiKey = this.config.get<string>('GOOGLE_MAPS_API_KEY');

    if (!apiKey) return null;

    const query = `${name}, ${destination}`;
    const key = query.toLowerCase();

    if (this.cache.has(key)) return this.cache.get(key) ?? null;

    let found: Coordinates | null = null;

    try {
      const response = await fetch(
        'https://places.googleapis.com/v1/places:searchText',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': apiKey,
            'X-Goog-FieldMask': 'places.location',
          },
          body: JSON.stringify({ textQuery: query, pageSize: 1 }),
          signal: AbortSignal.timeout(5000),
        },
      );

      if (response.ok) {
        const body = (await response.json()) as {
          places?: { location?: Partial<Coordinates> }[];
        };
        const location = body.places?.[0]?.location;

        if (
          typeof location?.latitude === 'number' &&
          typeof location.longitude === 'number'
        ) {
          found = {
            latitude: location.latitude,
            longitude: location.longitude,
          };
        }
      } else {
        this.logger.warn(`Venue lookup failed: HTTP ${response.status}`);
      }
    } catch {
      found = null;
    }

    this.cache.set(key, found);

    return found;
  }
}
