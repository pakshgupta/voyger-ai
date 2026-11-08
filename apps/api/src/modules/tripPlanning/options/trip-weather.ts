import { envValue } from 'src/config/env-value';
import type { WeatherDay, WeatherOutlook } from './trip-options.types';

/**
 * Weather for a trip's dates from Open-Meteo (free, no key).
 *
 * Real forecasts only reach ~16 days ahead. For trips further out we show what
 * the same dates were like last year, clearly labelled, which is still useful
 * for packing and pacing and is never presented as a forecast.
 */

const FORECAST_HORIZON_DAYS = 15;
const DAY_MS = 24 * 60 * 60 * 1000;
const TIMEOUT_MS = 8000;

interface DailyBlock {
  time?: string[];
  weather_code?: (number | null)[];
  temperature_2m_max?: (number | null)[];
  temperature_2m_min?: (number | null)[];
  precipitation_sum?: (number | null)[];
  precipitation_probability_max?: (number | null)[];
}

async function getJson<T>(url: URL): Promise<T> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) throw new Error(`Open-Meteo HTTP ${response.status}`);

  return (await response.json()) as T;
}

interface Place {
  latitude: number;
  longitude: number;
  /** IANA zone, e.g. "Europe/London". */
  timezone?: string;
  /** ISO 3166-1 alpha-2, e.g. "JP". */
  country_code?: string;
  name?: string;
  /** State or region, e.g. "Uttarakhand". */
  admin1?: string;
  country?: string;
}

/** "Kyoto, Japan" -> coordinates of the best match for "Kyoto". */
async function geocode(destination: string): Promise<Place | null> {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', destination.split(',')[0].trim());
  url.searchParams.set('count', '1');
  url.searchParams.set('language', 'en');

  let body: { results?: Place[] };
  try {
    body = await getJson<{ results?: Place[] }>(url);
  } catch (error) {
    // Open-Meteo is down or rate limiting: try Geoapify before giving up,
    // and rethrow (so nothing is cached) only when that fails too.
    const fallback = await geocodeRegion(destination);
    if (fallback) return fallback;
    throw error;
  }

  return body.results?.[0] ?? (await geocodeRegion(destination));
}

/**
 * Open-Meteo only knows towns by their official names, so regions and
 * everyday names ("Coorg" for Kodagu, "Ooty") come back empty. Geoapify's
 * geocoder knows them; it's the fallback when its key is set.
 */
async function geocodeRegion(destination: string): Promise<Place | null> {
  const key = envValue('GEOAPIFY_API_KEY');
  if (!key) return null;

  const url = new URL('https://api.geoapify.com/v1/geocode/search');
  url.searchParams.set('text', destination);
  url.searchParams.set('limit', '1');
  url.searchParams.set('format', 'json');
  url.searchParams.set('apiKey', key);

  const body = await getJson<{
    results?: {
      lat: number;
      lon: number;
      name?: string;
      city?: string;
      state?: string;
      country?: string;
      country_code?: string;
      timezone?: { name?: string };
    }[];
  }>(url).catch(() => null);
  const hit = body?.results?.[0];

  return hit
    ? {
        latitude: hit.lat,
        longitude: hit.lon,
        name: hit.name ?? hit.city ?? destination,
        admin1: hit.state,
        country: hit.country,
        country_code: hit.country_code?.toUpperCase(),
        timezone: hit.timezone?.name,
      }
    : null;
}

/** Places don't move; remember answers, including "not found". */
const placeCache = new Map<string, Place | null>();

async function cachedPlace(destination: string): Promise<Place | null> {
  const key = destination.trim().toLowerCase();

  if (placeCache.has(key)) return placeCache.get(key) ?? null;

  const place = await geocode(destination);
  placeCache.set(key, place);

  return place;
}

/**
 * The destination's IANA time zone, or null when it can't be found. Throws
 * when the geocoder is unreachable, so callers can tell "unknown" from
 * "try again later".
 */
export async function destinationTimeZone(
  destination: string,
): Promise<string | null> {
  return (await cachedPlace(destination))?.timezone ?? null;
}

/** Where a place is, or null when it can't be found. */
export async function placePosition(
  name: string,
): Promise<{ latitude: number; longitude: number } | null> {
  const place = await cachedPlace(name);
  return place
    ? { latitude: place.latitude, longitude: place.longitude }
    : null;
}

export interface PlaceSuggestion {
  /** "Mussoorie, Uttarakhand, India" */
  label: string;
  name: string;
  region?: string;
  country?: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
}

const suggestionCache = new Map<
  string,
  { at: number; items: PlaceSuggestion[] }
>();
const SUGGESTION_TTL_MS = 60 * 60 * 1000;

/**
 * Towns and cities matching what the traveler has typed, for the planner's
 * destination and starting point. Free (Open-Meteo), cached for an hour.
 */
export async function suggestPlaces(
  query: string,
  count = 6,
): Promise<PlaceSuggestion[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const key = `${q.toLowerCase()}:${count}`;
  const cached = suggestionCache.get(key);
  if (cached && Date.now() - cached.at < SUGGESTION_TTL_MS) return cached.items;

  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', q);
  url.searchParams.set('count', String(count));
  url.searchParams.set('language', 'en');

  const body = await getJson<{ results?: Place[] }>(url);
  const items = (body.results ?? [])
    .filter((p) => p.name)
    .map((p) => ({
      label: [p.name, p.admin1 !== p.name ? p.admin1 : undefined, p.country]
        .filter(Boolean)
        .join(', '),
      name: p.name!,
      region: p.admin1,
      country: p.country,
      countryCode: p.country_code,
      latitude: p.latitude,
      longitude: p.longitude,
    }))
    // The same town can come back twice (two admin entries); keep one.
    .filter((p, i, all) => all.findIndex((x) => x.label === p.label) === i);

  if (suggestionCache.size > 2000) suggestionCache.clear();
  suggestionCache.set(key, { at: Date.now(), items });

  return items;
}

/** The destination's country (ISO alpha-2), or null when unknown. */
export async function destinationCountry(
  destination: string,
): Promise<string | null> {
  return (await cachedPlace(destination))?.country_code?.toUpperCase() ?? null;
}

/** WMO weather code in words, for the planner prompt. */
export function describeWeatherCode(code: number): string {
  if (code === 0) return 'clear';
  if (code <= 2) return 'partly cloudy';
  if (code === 3) return 'cloudy';
  if (code <= 48) return 'fog';
  if (code <= 57) return 'drizzle';
  if (code <= 67 || (code >= 80 && code <= 82)) return 'rain';
  if (code <= 77 || code === 85 || code === 86) return 'snow';

  return 'thunderstorms';
}

/**
 * A day worth planning indoors. Forecasts carry a rain chance; last year's
 * data only has the amount. (Same rule as the web app's weather strip.)
 */
export function isWetDay(day: WeatherDay): boolean {
  return day.precipitationChance !== undefined
    ? day.precipitationChance >= 40 || (day.precipitation ?? 0) >= 5
    : (day.precipitation ?? 0) >= 2;
}

const shiftYear = (date: string, years: number) =>
  `${Number(date.slice(0, 4)) + years}${date.slice(4)}`;

export function toWeatherDays(daily: DailyBlock, yearShift = 0): WeatherDay[] {
  return (daily.time ?? []).flatMap((date, i) => {
    const tempMax = daily.temperature_2m_max?.[i];
    const tempMin = daily.temperature_2m_min?.[i];
    const code = daily.weather_code?.[i];

    if (tempMax == null || tempMin == null || code == null) return [];

    return [
      {
        date: shiftYear(date, yearShift),
        tempMax: Math.round(tempMax),
        tempMin: Math.round(tempMin),
        precipitation: daily.precipitation_sum?.[i] ?? undefined,
        precipitationChance:
          daily.precipitation_probability_max?.[i] ?? undefined,
        code,
      },
    ];
  });
}

export async function tripWeather(
  destination: string,
  startDate: string,
  endDate: string,
  now = new Date(),
): Promise<WeatherOutlook> {
  const place = await geocode(destination);

  if (!place) {
    return {
      status: 'empty',
      items: [],
      note: `We couldn't find weather for ${destination}.`,
    };
  }

  const daysAhead = (new Date(endDate).getTime() - now.getTime()) / DAY_MS;
  const forecast = daysAhead <= FORECAST_HORIZON_DAYS;

  const url = new URL(
    forecast
      ? 'https://api.open-meteo.com/v1/forecast'
      : 'https://archive-api.open-meteo.com/v1/archive',
  );
  url.searchParams.set('latitude', String(place.latitude));
  url.searchParams.set('longitude', String(place.longitude));
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set(
    'daily',
    [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'precipitation_sum',
      ...(forecast ? ['precipitation_probability_max'] : []),
    ].join(','),
  );
  url.searchParams.set(
    'start_date',
    forecast ? startDate : shiftYear(startDate, -1),
  );
  url.searchParams.set('end_date', forecast ? endDate : shiftYear(endDate, -1));

  const body = await getJson<{ daily?: DailyBlock }>(url);
  const items = toWeatherDays(body.daily ?? {}, forecast ? 0 : 1);

  if (!items.length) {
    return {
      status: 'empty',
      items,
      note: 'No weather data for these dates yet.',
    };
  }

  return {
    status: 'ok',
    items,
    basis: forecast ? 'forecast' : 'last_year',
    note: forecast
      ? 'Forecast for your dates. It can change, so check again before you go.'
      : 'Your trip is beyond the forecast range, so this is what the same dates were like last year.',
  };
}
