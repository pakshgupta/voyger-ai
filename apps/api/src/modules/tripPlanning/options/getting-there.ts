import type {
  GettingThereRequest,
  GettingThereAgent,
} from 'src/modules/ai/agents/gettingThere/gettingThere.agent';
import type { GettingThereResponse } from 'src/modules/ai/agents/gettingThere/gettingThere.schema';
import type { FlightProvider } from 'src/modules/ai/providers/flights/flight-provider.interface';
import {
  hubsNear,
  nearestAirports,
  type AirportHub,
  type StationHub,
} from './hubs';
import { haversineKm, roundKm } from './journey';
import { placePosition } from './trip-weather';
import type {
  FlightOption,
  GettingThere,
  OptionsRequest,
  TravelOption,
} from './trip-options.types';

/**
 * Door-to-door options for reaching the destination and coming back.
 *
 * Hubs are real (airports from OurAirports, stations from OpenStreetMap) and
 * flights are real schedules; the model only arranges them into options and
 * estimates fares. Anything it names that isn't in the lists is dropped, so
 * a flight into a town without an airport can't reach the traveler.
 */

/** Below this, nobody flies: don't spend an Aviationstack call. */
const FLIGHT_MIN_KM = 250;
const MAX_OPTIONS = 4;
const FLIGHTS_PER_OPTION = 6;
const DAY_MS = 86_400_000;

export interface GettingThereDeps {
  agent: Pick<GettingThereAgent, 'plan'>;
  flights: FlightProvider;
}

/**
 * Fares are estimates; asking twice must not give a different verdict on
 * the same trip. Worked-out options are kept for a while per trip.
 */
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const cache = new Map<string, { at: number; value: GettingThere }>();

const cacheKey = (r: OptionsRequest) =>
  [
    r.origin,
    r.destination,
    r.startDate,
    r.endDate,
    r.travelers,
    r.currency,
    r.travelMode ?? 'unsure',
  ]
    .map((part) =>
      String(part ?? '')
        .trim()
        .toLowerCase(),
    )
    .join('|');

/** Forgets every cached option (for tests). */
export function clearGettingThereCache() {
  cache.clear();
}

const daysUntil = (date: string) =>
  Math.max(
    0,
    Math.round((Date.parse(`${date}T00:00:00Z`) - Date.now()) / DAY_MS),
  );

const norm = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');

/** "ded" -> "DED"; the model sometimes writes "null" or ":NULL" for none. */
const hubCodeOf = (code: string | null | undefined) => {
  const upper = code?.trim().toUpperCase();
  return upper && /^[A-Z0-9]{2,5}$/.test(upper) && upper !== 'NULL'
    ? upper
    : undefined;
};

export async function gatherGettingThere(
  deps: GettingThereDeps,
  request: OptionsRequest,
): Promise<GettingThere> {
  const key = cacheKey(request);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value;

  const value = await workOutGettingThere(deps, request);

  // Only answers worth repeating: a failed lookup should be retried.
  if (value.status === 'ok') {
    if (cache.size > 1000) cache.clear();
    cache.set(key, { at: Date.now(), value });
  }

  return value;
}

async function workOutGettingThere(
  deps: GettingThereDeps,
  request: OptionsRequest,
): Promise<GettingThere> {
  if (!request.origin?.trim()) {
    return {
      status: 'needs_origin',
      items: [],
      note: 'Add where you are starting from to see ways to get there.',
    };
  }

  const [from, to] = await Promise.all([
    placePosition(request.origin).catch(() => null),
    placePosition(request.destination).catch(() => null),
  ]);

  if (!from || !to) {
    return {
      status: 'empty',
      items: [],
      note: `We couldn't find ${!from ? request.origin : request.destination} on the map, so travel options weren't worked out.`,
    };
  }

  const straightKm = roundKm(haversineKm(from, to));
  const originAirports = nearestAirports(from, { limit: 2, maxKm: 150 });
  const hubs = await hubsNear(to);
  const mode = request.travelMode ?? 'unsure';
  const flights =
    straightKm >= FLIGHT_MIN_KM || mode === 'flight'
      ? await findFlights(deps.flights, originAirports, hubs.airports, request)
      : [];

  const agentRequest: GettingThereRequest = {
    origin: request.origin,
    destination: request.destination,
    straightKm,
    startDate: request.startDate,
    endDate: request.endDate,
    daysAhead: daysUntil(request.startDate),
    travelers: request.travelers,
    currency: request.currency,
    preferredMode: mode,
    originAirports,
    destinationAirports: hubs.airports,
    destinationStations: hubs.stations,
    flights: flights.map((f) => ({
      from: f.origin,
      to: f.destination,
      airline: f.airline,
      flightNumber: f.flightNumber,
      departs: f.departureAt?.slice(11),
      arrives: f.arrivalAt?.slice(11),
    })),
  };

  const drafted = await deps.agent.plan(
    request.userId ?? 'system',
    agentRequest,
  );
  const items = checkTravelOptions(drafted, {
    originAirports,
    destinationAirports: hubs.airports,
    destinationStations: hubs.allStations,
    preferredMode: mode,
    flights,
  });

  // What's kept with the run: the hubs that were shown, not every halt.
  const shownHubs = { airports: hubs.airports, stations: hubs.stations };

  if (!items.length) {
    return {
      status: 'empty',
      items,
      note: 'No practical way there could be worked out from the airports and stations nearby.',
      hubs: shownHubs,
    };
  }

  return {
    status: 'ok',
    items,
    headline: drafted.headline,
    chosenId: items.find((o) => o.recommended)?.id ?? items[0].id,
    hubs: shownHubs,
    note: 'Fares are Voyager estimates for your group, there and back. Check live prices before you book.',
  };
}

/** Non-stop flights from the origin's airport to the best airport that has any. */
async function findFlights(
  provider: FlightProvider,
  origins: AirportHub[],
  destinations: AirportHub[],
  request: OptionsRequest,
): Promise<FlightOption[]> {
  const origin = origins[0];
  if (!origin) return [];

  // Rate limited: try the two best arrival airports at most.
  for (const destination of destinations.slice(0, 2)) {
    if (destination.code === origin.code) continue;

    try {
      const result = await provider.search({
        origin: origin.code,
        destination: destination.code,
        departureDate: request.startDate,
        adults: request.travelers,
        maxResults: FLIGHTS_PER_OPTION,
      });

      if (result.flights.length) {
        return result.flights.map((f) => ({
          id: f.id,
          airline: f.airline,
          flightNumber: f.flightNumber,
          origin: f.origin,
          destination: f.destination,
          departureAt: f.departureAt,
          arrivalAt: f.arrivalAt,
          duration: f.duration,
          stops: f.stops,
          source: f.source,
        }));
      }
    } catch {
      // Try the next airport; no schedules is not fatal.
    }
  }

  return [];
}

/**
 * Keeps only options that go through real hubs, with sane fares, cheapest
 * first. The traveler's preferred way is the pick when it's on the list;
 * otherwise Voyager's value pick.
 */
export function checkTravelOptions(
  drafted: GettingThereResponse,
  context: {
    originAirports: AirportHub[];
    destinationAirports: AirportHub[];
    destinationStations: StationHub[];
    preferredMode: string;
    flights: FlightOption[];
  },
): TravelOption[] {
  const airportCodes = new Set(context.destinationAirports.map((a) => a.code));
  const stationCodes = new Set(
    context.destinationStations.flatMap((s) =>
      s.code ? [s.code.toUpperCase()] : [],
    ),
  );
  const stationNames = context.destinationStations.map((s) => norm(s.name));

  const flightHubOk = (code: string | null) =>
    Boolean(code && airportCodes.has(code.toUpperCase()));
  const trainHubOk = (code: string | null, to: string) => {
    // Nothing to check against (the lookup found nothing or failed).
    if (!context.destinationStations.length) return true;
    if (code && stationCodes.has(code.toUpperCase())) return true;
    const place = norm(to);
    return stationNames.some((name) => name && place.includes(name));
  };

  const recommended = drafted.options[drafted.recommendedIndex];

  const kept = drafted.options.flatMap((option, index): TravelOption[] => {
    const flightLegs = option.legs.filter((l) => l.mode === 'flight');
    const trainLegs = option.legs.filter((l) => l.mode === 'train');

    if (option.mode === 'flight' && !flightLegs.length) return [];
    if (flightLegs.some((l) => !flightHubOk(l.hubCode))) return [];
    if (trainLegs.some((l) => !trainHubOk(l.hubCode, l.to))) return [];

    const low = Math.round(Math.min(option.fareLow, option.fareHigh));
    const high = Math.round(Math.max(option.fareLow, option.fareHigh));
    if (!(high > 0)) return [];

    const arrival = flightLegs.at(-1)?.hubCode?.toUpperCase();
    const schedules = arrival
      ? context.flights.filter((f) => f.destination === arrival)
      : [];

    return [
      {
        id: `travel-${index + 1}`,
        mode: option.mode,
        title: option.title,
        legs: option.legs.map((l) => ({
          mode: l.mode,
          from: l.from,
          to: l.to,
          ...(hubCodeOf(l.hubCode) && { hubCode: hubCodeOf(l.hubCode) }),
          hours: l.hours,
          ...(l.note && { note: l.note }),
        })),
        hoursOneWay: option.hoursOneWay,
        fareLow: low,
        fareHigh: high,
        why: option.why,
        caveats: option.caveats.slice(0, 3),
        recommended: option === recommended,
        ...(schedules.length && { flights: schedules }),
      },
    ];
  });

  const sorted = kept
    .sort((a, b) => a.fareHigh - b.fareHigh)
    .slice(0, MAX_OPTIONS);

  // The traveler said how they want to travel: honour it when it's possible.
  const preferred = sorted
    .filter((o) => o.mode === context.preferredMode)
    .sort((a, b) => a.fareHigh - b.fareHigh)[0];
  const pick = preferred ?? sorted.find((o) => o.recommended) ?? sorted[0];

  return sorted.map((o) => ({ ...o, recommended: o === pick }));
}

/** The option a plan is built around: the chosen one, else the pick. */
export function chosenTravel(
  travel: GettingThere | undefined,
  travelId?: string | null,
): TravelOption | undefined {
  const items = travel?.items ?? [];
  const id = travelId ?? travel?.chosenId;

  return items.find((o) => o.id === id) ?? items.find((o) => o.recommended);
}
