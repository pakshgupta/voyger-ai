import { envValue } from 'src/config/env-value';
import { AIRPORTS } from './data/airports';
import { haversineKm, roundKm } from './journey';

/**
 * The airports and railway stations near a place. Many destinations have
 * neither (Mussoorie: fly or take the train to Dehradun, then 35 km by road),
 * so the planner needs the real nearest hubs instead of assuming the town
 * has its own.
 */

interface Position {
  latitude: number;
  longitude: number;
}

export interface AirportHub {
  /** IATA code, e.g. "DED". */
  code: string;
  name: string;
  city: string;
  country: string;
  /** Straight-line km from the place. */
  km: number;
  size: 'large' | 'medium' | 'small';
}

export interface StationHub {
  /** Station code where known (Indian Railways "DDN"). */
  code?: string;
  name: string;
  km: number;
}

export interface Hubs {
  airports: AirportHub[];
  /** The nearest stations and the junctions around: what the planner sees. */
  stations: StationHub[];
  /**
   * Every station within reach, to check a planner's choice against: a big
   * junction 80 km out (Hassan for Coorg) is often the real railhead.
   */
  allStations: StationHub[];
}

/** An airport this close is the place's own. */
export const OWN_HUB_KM = 25;

/** Small airports have few flights: worth a longer drive to a bigger one. */
const SIZE_WEIGHT = { L: 1, M: 1.15, S: 1.6 } as const;
const SIZE_NAME = { L: 'large', M: 'medium', S: 'small' } as const;

/** The airports worth flying into for a place, best first. */
export function nearestAirports(
  position: Position,
  { limit = 3, maxKm = 300 } = {},
): AirportHub[] {
  return AIRPORTS.map(
    ([code, name, city, country, latitude, longitude, size]) => ({
      code,
      name,
      city,
      country,
      size,
      km: haversineKm(position, { latitude, longitude }),
    }),
  )
    .filter((a) => a.km <= maxKm)
    .sort((a, b) => a.km * SIZE_WEIGHT[a.size] - b.km * SIZE_WEIGHT[b.size])
    .slice(0, limit)
    .map((a) => ({ ...a, km: roundKm(a.km), size: SIZE_NAME[a.size] }));
}

/** An airport by its IATA code, for showing a resolved code to the traveler. */
export function airportByCode(code: string): AirportHub | null {
  const row = AIRPORTS.find(([c]) => c === code.toUpperCase());
  if (!row) return null;

  const [, name, city, country, , , size] = row;

  return { code: row[0], name, city, country, km: 0, size: SIZE_NAME[size] };
}

const STATION_RADIUS_M = 150_000;
const STATIONS = 12;
const MAX_JUNCTIONS = 8;
const TIMEOUT_MS = 8000;

interface StationFeature {
  properties?: {
    name?: string;
    distance?: number;
    datasource?: { raw?: { ref?: string | number; railway?: string } };
  };
}

const stationCache = new Map<
  string,
  { shown: StationHub[]; all: StationHub[] }
>();

/**
 * Railway stations around a place from OpenStreetMap (Geoapify), nearest
 * first: the ones to show (nearest plus junctions) and all of them. Empty
 * when there's no key, nothing nearby, or the lookup fails.
 */
export async function nearbyStations(
  position: Position,
): Promise<{ shown: StationHub[]; all: StationHub[] }> {
  const none = { shown: [], all: [] };
  const key = envValue('GEOAPIFY_API_KEY');
  if (!key) return none;

  const cacheKey = `${position.latitude.toFixed(2)},${position.longitude.toFixed(2)}`;
  const cached = stationCache.get(cacheKey);
  if (cached) return cached;

  const lonLat = `${position.longitude},${position.latitude}`;
  const url = new URL('https://api.geoapify.com/v2/places');
  url.searchParams.set('categories', 'public_transport.train');
  url.searchParams.set('filter', `circle:${lonLat},${STATION_RADIUS_M}`);
  url.searchParams.set('bias', `proximity:${lonLat}`);
  url.searchParams.set('limit', '200');
  url.searchParams.set('apiKey', key);

  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return none;

    const body = (await response.json()) as { features?: StationFeature[] };
    const seen = new Set<string>();
    const stations = (body.features ?? []).flatMap((f): StationHub[] => {
      const p = f.properties;
      const raw = p?.datasource?.raw;
      // Tram and metro stops share the category; real stations say so.
      if (!p?.name || raw?.railway !== 'station') return [];
      if (seen.has(p.name)) return [];
      seen.add(p.name);

      return [
        {
          name: p.name,
          ...(raw.ref !== undefined && { code: String(raw.ref) }),
          km: roundKm((p.distance ?? 0) / 1000),
        },
      ];
    });

    // Junctions get the long-distance trains; keep them even if further out.
    const junctions = stations
      .filter((s) => /junction|jn\b|terminus|cantt/i.test(s.name))
      .slice(0, MAX_JUNCTIONS);
    const shown = [...stations.slice(0, STATIONS), ...junctions]
      .filter((s, i, all) => all.indexOf(s) === i)
      .sort((a, b) => a.km - b.km);
    const found = { shown, all: stations };

    if (stationCache.size > 500) stationCache.clear();
    stationCache.set(cacheKey, found);

    return found;
  } catch {
    return none;
  }
}

/** Airports and stations near a place, gathered together. */
export async function hubsNear(
  position: Position | null,
  { stations = true } = {},
): Promise<Hubs> {
  if (!position) return { airports: [], stations: [], allStations: [] };

  const found = stations
    ? await nearbyStations(position)
    : { shown: [], all: [] };

  return {
    airports: nearestAirports(position),
    stations: found.shown,
    allStations: found.all,
  };
}
