import type {
  GettingThereRequest,
  GettingThereAgent,
} from 'src/modules/ai/agents/gettingThere/gettingThere.agent';
import type {
  GettingThereResponse,
  TravelOptionDraft,
} from 'src/modules/ai/agents/gettingThere/gettingThere.schema';
import type { FlightProvider } from 'src/modules/ai/providers/flights/flight-provider.interface';
import {
  hubsNear,
  nearestAirports,
  type AirportHub,
  type StationHub,
} from './hubs';
import { haversineKm, roundKm } from './journey';
import {
  fareRange,
  liveFaresEnabled,
  searchFares,
  type FareOffer,
} from './flight-fares';
import { railClassOf, railFareRange } from './rail-fares';
import { exchangeRate } from './fx';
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

  const fares =
    flights.length || straightKm >= FLIGHT_MIN_KM || mode === 'flight'
      ? await findLiveFares(originAirports, hubs.airports, request)
      : {};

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
    liveFares: Object.entries(fares).map(([to, f]) => ({
      to,
      low: f.low,
      high: f.high,
      stops: f.offers[0]?.outbound.stops ?? 0,
    })),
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
  // Train fares inside India come from the Railways fare table (in rupees).
  const domestic =
    originAirports[0]?.country === 'IN' &&
    (hubs.airports[0]?.country ?? 'IN') === 'IN';
  const inrRate = domestic
    ? await exchangeRate('INR', request.currency).catch(() => null)
    : null;

  const items = checkTravelOptions(drafted, {
    originAirports,
    destinationAirports: hubs.airports,
    destinationStations: hubs.allStations,
    preferredMode: mode,
    flights,
    fares,
    ...(inrRate && {
      rail: {
        straightKm,
        travelers: request.travelers,
        inrRate,
      },
    }),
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

/** Live fares, by arrival airport, already in the trip currency. */
export type LiveFares = Record<
  string,
  { low: number; high: number; offers: FareOffer[] }
>;

/**
 * Live return fares from the origin's airport to the destination's two best
 * airports, converted to the trip currency. Empty without a Duffel token or
 * when nothing could be priced.
 */
async function findLiveFares(
  origins: AirportHub[],
  destinations: AirportHub[],
  request: OptionsRequest,
): Promise<LiveFares> {
  const origin = origins[0];
  if (!origin || !liveFaresEnabled()) return {};

  const found: LiveFares = {};
  for (const destination of destinations.slice(0, 2)) {
    if (destination.code === origin.code) continue;

    const offers = await searchFares({
      origin: origin.code,
      destination: destination.code,
      departDate: request.startDate,
      returnDate: request.endDate,
      adults: request.travelers,
    });
    if (!offers?.length) continue;

    const rate = await exchangeRate(offers[0].currency, request.currency);
    if (!rate) continue;

    const converted = offers
      .filter((o) => o.currency === offers[0].currency)
      .map((o) => ({
        ...o,
        total: Math.round(o.total * rate),
        currency: request.currency,
      }));
    const range = fareRange(converted);
    if (range) found[destination.code] = { ...range, offers: converted };
  }

  return found;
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
    /** Live fares by arrival airport; they replace estimates for flights. */
    fares?: LiveFares;
    /** Calculate Indian train fares (whole group, both ways) when set. */
    rail?: { straightKm: number; travelers: number; inrRate: number };
  },
): TravelOption[] {
  const legFares = (leg: TravelOptionDraft['legs'][number]) => {
    const live =
      leg.mode === 'flight'
        ? context.fares?.[hubCodeOf(leg.hubCode) ?? '']
        : undefined;
    if (live) {
      return {
        fareLow: live.low,
        fareHigh: live.high,
        fareBasis: 'live' as const,
      };
    }

    if (leg.mode === 'train' && context.rail) {
      const { straightKm, travelers, inrRate } = context.rail;
      const railClass = leg.railClass ?? railClassOf(leg.note);
      const perPerson = railFareRange(railClass, straightKm);
      const tickets = travelers * 2;

      return {
        railClass,
        fareLow: Math.round(perPerson.low * tickets * inrRate),
        fareHigh: Math.round(perPerson.high * tickets * inrRate),
        fareBasis: 'railways' as const,
      };
    }

    const low = Math.max(0, Math.min(leg.fareLow, leg.fareHigh));
    const high = Math.max(0, leg.fareLow, leg.fareHigh);
    return {
      ...(leg.railClass && { railClass: leg.railClass }),
      fareLow: Math.round(low),
      fareHigh: Math.round(high),
      fareBasis: 'estimate' as const,
    };
  };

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

    const legs = option.legs.map((l) => ({ leg: l, fare: legFares(l) }));
    // The option is the sum of its legs; the model's own total only when it
    // didn't price the legs.
    const summed = legs.reduce(
      (sum, { fare }) => ({
        low: sum.low + fare.fareLow,
        high: sum.high + fare.fareHigh,
      }),
      { low: 0, high: 0 },
    );
    const low =
      summed.high > 0
        ? summed.low
        : Math.round(Math.min(option.fareLow, option.fareHigh));
    const high =
      summed.high > 0
        ? summed.high
        : Math.round(Math.max(option.fareLow, option.fareHigh));
    if (!(high > 0)) return [];

    const arrival = flightLegs.at(-1)?.hubCode?.toUpperCase();
    // Priced offers when there are live fares; else the bare schedules.
    const offers = arrival ? context.fares?.[arrival]?.offers : undefined;
    const schedules = offers?.length
      ? offers.map(offerToFlight)
      : arrival
        ? context.flights.filter((f) => f.destination === arrival)
        : [];

    return [
      {
        id: `travel-${index + 1}`,
        mode: option.mode,
        title: option.title,
        legs: legs.map(({ leg: l, fare }) => ({
          mode: l.mode,
          from: l.from,
          to: l.to,
          ...(hubCodeOf(l.hubCode) && { hubCode: hubCodeOf(l.hubCode) }),
          hours: l.hours,
          ...(l.note && { note: l.note }),
          ...fare,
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

/** A live offer as a flight to show: the outbound, with the group's price. */
function offerToFlight(offer: FareOffer, index: number): FlightOption {
  const out = offer.outbound;

  return {
    id: `fare-${index}-${out.flightNumbers.join('-')}`,
    airline: offer.airline ?? out.airline,
    flightNumber: out.flightNumbers.join(' + '),
    origin: out.origin,
    destination: out.destination,
    departureAt: out.departAt,
    arrivalAt: out.arriveAt,
    stops: out.stops,
    price: offer.total,
    currency: offer.currency,
    source: 'duffel',
  };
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
