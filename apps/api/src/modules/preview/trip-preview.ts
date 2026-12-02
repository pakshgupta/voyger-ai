import { envValue } from 'src/config/env-value';
import { emergencyFor } from '../safety/emergency-numbers';
import { MIN_DAILY_INR } from '../tripPlanning/options/budget';
import {
  nearbyStations,
  nearestAirports,
  OWN_HUB_KM,
  type StationHub,
} from '../tripPlanning/options/hubs';
import {
  DAY_TRIP_KM,
  FLIGHT_WORTHWHILE_KM,
  haversineKm,
  journeyHours,
  roundKm,
} from '../tripPlanning/options/journey';
import { railFareRange } from '../tripPlanning/options/rail-fares';
import {
  destinationCountry,
  placePosition,
} from '../tripPlanning/options/trip-weather';

/**
 * A first look at a trip for someone who hasn't signed up: how they would
 * really get there, a rough read of the budget, and the number to call. It
 * uses no AI and nothing paid per request (geocoding is Open-Meteo, airports
 * are a local dataset, rail fares come from the Railways fare table).
 *
 * It is deliberately NOT a trip cost calculator: no grand total, no itemised
 * stay or food costs, no ranking of destinations. Those need real stays and
 * real days, which is what planning with Voyager is for.
 */

interface Position {
  latitude: number;
  longitude: number;
}

interface Located extends Position {
  /** ISO alpha-2, or null when unknown. */
  country: string | null;
}

export interface PreviewDeps {
  locate: (place: string) => Promise<Located | null>;
  stations: (position: Position) => Promise<StationHub[]>;
}

async function plainLookup(name: string): Promise<Located | null> {
  const [position, country] = await Promise.all([
    placePosition(name),
    destinationCountry(name),
  ]);
  return position ? { ...position, country } : null;
}

const placeCache = new Map<string, Located | null>();

const simplify = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[^a-zA-Z ]/g, '')
    .trim()
    .toLowerCase();

interface GeoapifyHit {
  lat: number;
  lon: number;
  country_code?: string;
  name?: string;
  city?: string;
  county?: string;
  state?: string;
  street?: string;
  housenumber?: string;
  formatted?: string;
}

/**
 * Geoapify, leaning towards India without insisting on it: it ranks by how
 * well known a place is, so "Goa" is the state, "Manali" is the one in
 * Himachal, "Coorg" is Kodagu, and "Dubai" is still in the UAE.
 */
async function geocodeLeaningIndia(name: string): Promise<Located | null> {
  const key = envValue('GEOAPIFY_API_KEY');
  if (!key) return null;

  const url = new URL('https://api.geoapify.com/v1/geocode/search');
  url.searchParams.set('text', name);
  url.searchParams.set('bias', 'countrycode:in');
  url.searchParams.set('limit', '1');
  url.searchParams.set('format', 'json');
  url.searchParams.set('apiKey', key);

  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`Geoapify ${response.status}`);
  const hit = ((await response.json()) as { results?: GeoapifyHit[] })
    .results?.[0];
  if (!hit) return null;

  // A shop or street that happens to carry the name ("Delhi master salon")
  // is not the place; neither is anything not named as typed.
  const wanted = simplify(name);
  const named = [hit.name, hit.city, hit.county, hit.state, hit.formatted].some(
    (field) => field && simplify(field).startsWith(wanted),
  );
  if (!named || hit.street || hit.housenumber) return null;

  return {
    latitude: hit.lat,
    longitude: hit.lon,
    country: hit.country_code?.toUpperCase() ?? null,
  };
}

/**
 * Where a place is. The trip starter is for travellers from India, and the
 * free geocoder's first answer for "Goa" is Genoa, Italy, so Geoapify (with
 * a lean towards India) goes first and the free geocoder is the fallback.
 */
export async function locateFromIndia(name: string): Promise<Located | null> {
  const cacheKey = name.trim().toLowerCase();
  if (placeCache.has(cacheKey)) return placeCache.get(cacheKey) ?? null;

  let found: Located | null = null;
  let failed = false;
  try {
    found = await geocodeLeaningIndia(name);
  } catch {
    failed = true;
  }
  found ??= await plainLookup(name).catch(() => null);

  // Don't remember an answer that came from a failed lookup.
  if (!failed) {
    if (placeCache.size > 2000) placeCache.clear();
    placeCache.set(cacheKey, found);
  }
  return found;
}

export const defaultPreviewDeps: PreviewDeps = {
  locate: locateFromIndia,
  stations: async (p) => (await nearbyStations(p)).shown,
};

export interface PreviewQuery {
  from: string;
  to: string;
  days: number;
  travelers: number;
  /** Whole trip, whole group, in rupees; null when not given. */
  budget: number | null;
}

export interface PreviewWay {
  mode: 'train' | 'road' | 'flight' | 'local';
  title: string;
  detail: string;
  /** One person, one way, in rupees, when it can be worked out honestly. */
  fare?: { low: number; high: number; basis: string };
  /** About how long over land, one way. */
  hours?: number;
}

export interface TripPreview {
  from: string;
  to: string;
  days: number;
  travelers: number;
  /** Straight-line distance, rounded; null when the start wasn't found. */
  straightKm: number | null;
  /** Both ends in India: rail fares and the budget read apply. */
  domestic: boolean;
  /** How you arrive: the destination's own hub or the nearest one. */
  arrival: string;
  ways: PreviewWay[];
  budget: {
    amount: number;
    verdict: 'short' | 'tight' | 'workable';
    /** Per person per day for stay, food and sights after travel. */
    perPersonDay: number;
    note: string;
  } | null;
  /** Why there is no budget read, when there isn't one. */
  budgetNote: string | null;
  emergency: {
    country: string | null;
    number: string;
    label: string;
    known: boolean;
  };
}

/** The class most budget travellers book, and the cheapest one. */
const TRAIN_CLASS = '3A' as const;
const CHEAP_CLASS = 'SL' as const;
/** Trains for anything shorter aren't worth pricing. */
const MIN_TRAIN_KM = 80;
/** Beyond this, a road trip stops being a sensible suggestion. */
const MAX_ROAD_KM = 700;
/**
 * Only show trains when a station is this close. Further out, the nearest
 * station is often a branch line nobody takes (Joginder Nagar for Manali).
 */
const MAX_STATION_KM = 30;
/** Roads wind: about this much longer than the straight line. */
const ROAD_FACTOR = 1.3;
/**
 * Typical bus fares in India per km of road, one person: state ordinary
 * buses at the low end, private AC sleepers at the high end.
 */
const BUS_PER_KM = { low: 1.2, high: 2.5 } as const;
const roundTo10 = (n: number) => Math.round(n / 10) * 10;
/** Below this per person per day (stay, food, sights), it's budget stays only. */
const TIGHT_PER_DAY = 1500;

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

/** "Dehradun (Jauligrant)" -> "Dehradun": the code already says which. */
const cityName = (city: string) => city.replace(/\s*\(.*?\)/g, '').trim();

function arrivalLine(
  to: string,
  airport: { code: string; city: string; km: number } | undefined,
  station: StationHub | undefined,
): string {
  const ownAirport = airport && airport.km <= OWN_HUB_KM;
  const ownStation = station && station.km <= 10;
  if (ownAirport && ownStation) {
    return `${to} has its own airport (${airport.code}) and railway station.`;
  }
  if (ownStation) return `${to} has a railway station: ${station.name}.`;
  if (ownAirport) return `${to} has its own airport (${airport.code}).`;

  const near = [
    station && `${station.name} station is ${station.km} km away`,
    airport &&
      `the nearest airport is ${cityName(airport.city)} (${airport.code}), ${airport.km} km`,
  ].filter(Boolean);

  return near.length
    ? `${to} has no airport or station of its own: ${near.join(', and ')}.`
    : `${to} is reached by road.`;
}

export async function tripPreview(
  q: PreviewQuery,
  deps: PreviewDeps = defaultPreviewDeps,
): Promise<TripPreview | null> {
  const [to, from] = await Promise.all([
    deps.locate(q.to),
    deps.locate(q.from).catch(() => null),
  ]);
  if (!to) return null;
  const toCountry = to.country;
  const fromCountry = from?.country ?? null;

  const km = from ? roundKm(haversineKm(from, to)) : null;
  const domestic = toCountry === 'IN' && fromCountry === 'IN';
  const [airport] = nearestAirports(to, { limit: 1 });
  const stations = domestic ? await deps.stations(to).catch(() => []) : [];
  const station = stations[0];

  const ways: PreviewWay[] = [];
  let travelLow = 0;
  let travelHigh = 0;
  let travelKnown = km !== null;

  if (km !== null && km <= DAY_TRIP_KM) {
    ways.push({
      mode: 'local',
      title: 'Close enough for day trips',
      detail: `About ${km} km as the crow flies. Voyager can plan it without a stay.`,
    });
  } else if (km !== null) {
    if (
      domestic &&
      km >= MIN_TRAIN_KM &&
      station &&
      station.km <= MAX_STATION_KM
    ) {
      const train = railFareRange(TRAIN_CLASS, km);
      const cheap = railFareRange(CHEAP_CLASS, km);
      ways.push({
        mode: 'train',
        // The nearest station isn't always where the trains go (a junction
        // further out can be), so name it as the nearest, not as the route.
        title: 'By train',
        detail:
          station.km <= 10
            ? `3AC, or sleeper from ${inr(cheap.low)}. Voyager finds the trains that run on your dates when you plan.`
            : `Nearest station: ${station.name}, ${station.km} km from ${q.to}. 3AC, or sleeper from ${inr(cheap.low)}.`,
        fare: {
          low: train.low,
          high: train.high,
          basis: 'the Indian Railways fare table',
        },
        hours: journeyHours('train', km) ?? undefined,
      });
      travelLow = cheap.low * 2 * q.travelers;
      travelHigh = train.high * 2 * q.travelers;
    }

    if (km <= MAX_ROAD_KM) {
      const roadKm = km * ROAD_FACTOR;
      const bus = domestic
        ? {
            low: roundTo10(roadKm * BUS_PER_KM.low),
            high: roundTo10(roadKm * BUS_PER_KM.high),
            basis: 'typical bus fares by road distance',
          }
        : undefined;
      ways.push({
        mode: 'road',
        title: 'Bus or your own car',
        detail: bus
          ? 'From state buses to private AC sleepers. Fuel for your own car is worked out when you plan.'
          : 'Fares and fuel are worked out when you plan.',
        ...(bus && { fare: bus }),
        hours: journeyHours('bus', km) ?? undefined,
      });
      // No train priced: read the budget against the bus instead.
      if (bus && !travelHigh) {
        travelLow = bus.low * 2 * q.travelers;
        travelHigh = bus.high * 2 * q.travelers;
      }
    }

    if (km >= FLIGHT_WORTHWHILE_KM && airport) {
      ways.push({
        mode: 'flight',
        title: `Fly into ${cityName(airport.city)} (${airport.code})`,
        detail:
          airport.km <= OWN_HUB_KM
            ? 'Fares are checked for your dates when you plan.'
            : `Then ${airport.km} km by road. Fares are checked for your dates when you plan.`,
      });
      // Without a fare we can't read the budget honestly.
      if (!travelHigh) travelKnown = false;
    }
  }

  let budget: TripPreview['budget'] = null;
  let budgetNote: string | null = null;

  if (q.budget === null) {
    budgetNote = null;
  } else if (!domestic) {
    budgetNote =
      'For trips abroad, Voyager checks the budget against live prices when you plan.';
  } else if (!travelKnown) {
    budgetNote =
      'This one needs flight prices for your dates; Voyager checks them when you plan.';
  } else {
    const people = q.travelers;
    const floor = travelLow + MIN_DAILY_INR.domestic * q.days * people;
    const perPersonDay = Math.max(
      0,
      Math.round((q.budget - travelHigh) / (q.days * people)),
    );
    const verdict =
      q.budget < floor
        ? 'short'
        : perPersonDay < TIGHT_PER_DAY
          ? 'tight'
          : 'workable';

    budget = {
      amount: q.budget,
      verdict,
      perPersonDay,
      note:
        verdict === 'short'
          ? 'Below the least a trip like this costs, even on the cheapest stays and street food. Fewer days or a bigger budget would help.'
          : verdict === 'tight'
            ? `After travel, about ${inr(perPersonDay)} per person a day for the stay, food and sights. Doable with hostels or homestays.`
            : `After travel, about ${inr(perPersonDay)} per person a day for the stay, food and sights.`,
    };
  }

  const e = emergencyFor(toCountry);
  const primary = e.numbers.find((n) => n.primary) ?? e.numbers[0];

  return {
    from: q.from,
    to: q.to,
    days: q.days,
    travelers: q.travelers,
    straightKm: km,
    domestic,
    arrival: arrivalLine(
      q.to,
      airport,
      station && station.km <= MAX_STATION_KM ? station : undefined,
    ),
    ways,
    budget,
    budgetNote,
    emergency: {
      country: e.country,
      number: primary.number,
      label: primary.label,
      known: e.known,
    },
  };
}
