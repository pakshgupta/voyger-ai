import { Injectable } from '@nestjs/common';

import { GeoapifyProvider } from '../../ai/providers/geoapify/geoapify.provider';
import { placePosition } from './trip-weather';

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
 * cards have no location), so they can be placed on the trip map. One free
 * Geoapify geocode per venue, biased towards the destination.
 */
@Injectable()
export class GeoapifyVenueLocator implements VenueLocator {
  private readonly cache = new Map<string, Coordinates | null>();

  constructor(private readonly geoapify: GeoapifyProvider) {}

  async locate(name: string, destination: string): Promise<Coordinates | null> {
    const query = `${name}, ${destination}`;
    const key = query.toLowerCase();

    if (this.cache.has(key)) return this.cache.get(key) ?? null;

    let found: Coordinates | null = null;

    try {
      const near = await placePosition(destination).catch(() => null);
      found = await this.geoapify.geocode(query, near ?? undefined);
    } catch {
      found = null;
    }

    this.cache.set(key, found);

    return found;
  }
}
