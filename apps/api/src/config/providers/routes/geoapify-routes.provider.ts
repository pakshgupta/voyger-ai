import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type {
  RouteResult,
  RouteSearchRequest,
  RoutesProvider,
  RouteTravelMode,
} from './routes-provider.interface';

/**
 * Routes from Geoapify (OpenStreetMap), on the same free key as places.
 * Stops are visited in the order given: Geoapify's routing API does not
 * reorder waypoints, so `optimizeWaypoints` is ignored.
 */

const BASE = 'https://api.geoapify.com/v1/routing';
const TIMEOUT_MS = 10000;

const MODES: Record<RouteTravelMode, string> = {
  DRIVE: 'drive',
  WALK: 'walk',
  BICYCLE: 'bicycle',
  TWO_WHEELER: 'motorcycle',
  TRANSIT: 'approximated_transit',
};

interface RoutingResponse {
  features?: {
    properties?: {
      distance?: number;
      time?: number;
      legs?: { distance?: number; time?: number }[];
    };
  }[];
}

@Injectable()
export class GeoapifyRoutesProvider implements RoutesProvider {
  constructor(private readonly config: ConfigService) {}

  async calculateRoute(request: RouteSearchRequest): Promise<RouteResult> {
    const apiKey = this.config.get<string>('GEOAPIFY_API_KEY');
    if (!apiKey) {
      throw new ServiceUnavailableException('GEOAPIFY_API_KEY is not set');
    }

    const waypoints = [
      request.origin,
      ...(request.intermediates ?? []),
      request.destination,
    ]
      .map((p) => `${p.latitude},${p.longitude}`)
      .join('|');

    const url = new URL(BASE);
    url.searchParams.set('waypoints', waypoints);
    url.searchParams.set('mode', MODES[request.travelMode ?? 'DRIVE']);
    url.searchParams.set('apiKey', apiKey);

    let body: RoutingResponse;
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      body = (await response.json()) as RoutingResponse;
    } catch {
      throw new ServiceUnavailableException('Geoapify routing failed.');
    }

    const route = body.features?.[0]?.properties;
    if (!route) {
      throw new ServiceUnavailableException('Geoapify returned no route.');
    }

    const durationSeconds = Math.round(route.time ?? 0);

    return {
      distanceMeters: Math.round(route.distance ?? 0),
      durationSeconds,
      duration: `${durationSeconds}s`,
      legs: route.legs?.map((leg) => ({
        distanceMeters: Math.round(leg.distance ?? 0),
        durationSeconds: Math.round(leg.time ?? 0),
      })),
      provider: 'geoapify_routing',
    };
  }
}
