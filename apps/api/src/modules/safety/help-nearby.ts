import { envValue } from 'src/config/env-value';
import { haversineKm, roundKm } from '../tripPlanning/options/journey';

/**
 * Hospitals, police stations and pharmacies around where the traveler
 * stays, from OpenStreetMap through Geoapify. Real places only, nearest
 * first, with a phone number when the map has one.
 */

export type HelpKind = 'hospital' | 'police' | 'pharmacy';

export interface HelpPlace {
  /** In English when the map has it. */
  name: string;
  /** The name as written locally, when it differs (to show a driver). */
  localName?: string;
  /** A hospital the map marks as having an emergency department. */
  emergency?: boolean;
  kind: HelpKind;
  km: number;
  address?: string;
  phone?: string;
  /** Directions on OpenStreetMap. */
  mapUrl: string;
  /** Open around the clock, when the map says so. */
  open24h?: boolean;
}

interface Position {
  latitude: number;
  longitude: number;
}

const CATEGORY: Record<HelpKind, string> = {
  hospital: 'healthcare.hospital',
  police: 'service.police',
  pharmacy: 'healthcare.pharmacy',
};

const RADIUS_M = 15_000;
const PER_KIND = 4;
const TIMEOUT_MS = 8000;
const TTL_MS = 24 * 60 * 60 * 1000;
const cache = new Map<string, { at: number; places: HelpPlace[] }>();

interface Feature {
  properties?: {
    name?: string;
    name_international?: { en?: string };
    lat?: number;
    lon?: number;
    address_line2?: string;
    datasource?: {
      raw?: {
        phone?: string;
        'contact:phone'?: string;
        opening_hours?: string;
        emergency?: string;
        'healthcare:speciality'?: string;
      };
    };
  };
}

/** "+91 135 263 2005;+91 ..." -> "+91 135 263 2005" */
const firstPhone = (raw?: string) => raw?.split(/[;,]/)[0]?.trim() || undefined;

async function placesOf(
  kind: HelpKind,
  at: Position,
  key: string,
): Promise<HelpPlace[]> {
  const lonLat = `${at.longitude},${at.latitude}`;
  const url = new URL('https://api.geoapify.com/v2/places');
  url.searchParams.set('categories', CATEGORY[kind]);
  url.searchParams.set('filter', `circle:${lonLat},${RADIUS_M}`);
  url.searchParams.set('bias', `proximity:${lonLat}`);
  url.searchParams.set('limit', '20');
  url.searchParams.set('apiKey', key);

  const response = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) return [];

  const body = (await response.json()) as { features?: Feature[] };
  const seen = new Set<string>();

  const places = (body.features ?? []).flatMap((f): HelpPlace[] => {
    const p = f.properties;
    if (!p?.name || p.lat === undefined || p.lon === undefined) return [];
    if (seen.has(p.name)) return [];
    seen.add(p.name);

    const raw = p.datasource?.raw;
    // A dental or eye hospital is no help in an emergency.
    if (/dentist|ophthalm/i.test(raw?.['healthcare:speciality'] ?? ''))
      return [];
    const english = p.name_international?.en?.trim();
    const phone = firstPhone(raw?.phone ?? raw?.['contact:phone']);

    return [
      {
        name: english || p.name,
        ...(english && english !== p.name && { localName: p.name }),
        kind,
        ...(kind === 'hospital' &&
          raw?.emergency === 'yes' && { emergency: true }),
        km: roundKm(haversineKm(at, { latitude: p.lat, longitude: p.lon })),
        ...(p.address_line2 && { address: p.address_line2 }),
        ...(phone && { phone }),
        mapUrl: `https://www.openstreetmap.org/directions?from=${at.latitude},${at.longitude}&to=${p.lat},${p.lon}`,
        ...(raw?.opening_hours === '24/7' && { open24h: true }),
      },
    ];
  });

  // Hospitals with an emergency department first, then nearest first.
  return places
    .sort(
      (a, b) =>
        Number(b.emergency ?? false) - Number(a.emergency ?? false) ||
        a.km - b.km,
    )
    .slice(0, PER_KIND);
}

/**
 * Help near a place, by kind. Empty lists (never an error) when there's no
 * key or the lookup fails: the emergency numbers still work.
 */
export async function helpNearby(
  at: Position,
): Promise<Record<HelpKind, HelpPlace[]>> {
  const empty = { hospital: [], police: [], pharmacy: [] };
  const key = envValue('GEOAPIFY_API_KEY');
  if (!key) return empty;

  const cacheKey = `${at.latitude.toFixed(3)},${at.longitude.toFixed(3)}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < TTL_MS) return group(hit.places);

  const kinds = Object.keys(CATEGORY) as HelpKind[];
  const found = await Promise.all(
    kinds.map((kind) => placesOf(kind, at, key).catch(() => [])),
  );
  const places = found.flat();

  if (places.length) {
    if (cache.size > 500) cache.clear();
    cache.set(cacheKey, { at: Date.now(), places });
  }

  return places.length ? group(places) : empty;
}

function group(places: HelpPlace[]): Record<HelpKind, HelpPlace[]> {
  return {
    hospital: places.filter((p) => p.kind === 'hospital'),
    police: places.filter((p) => p.kind === 'police'),
    pharmacy: places.filter((p) => p.kind === 'pharmacy'),
  };
}
