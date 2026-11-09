import { envValue } from 'src/config/env-value';

/**
 * Live flight fares from Duffel (DUFFEL_ACCESS_TOKEN). Off without a token:
 * flights then keep their schedules from Aviationstack and Voyager's fare
 * estimate. Searching is free on Duffel; prices are what airlines are selling
 * right now and can change until booked, so they're shown as "live fares".
 *
 * A return search for the whole group: each offer's total is everyone, both
 * ways, which is exactly the figure the budget is checked against.
 */

const DUFFEL_URL = 'https://api.duffel.com/air/offer_requests';
/** Airlines that answer slower than this are left out (Duffel: 2-60 s). */
const SUPPLIER_TIMEOUT_MS = 12_000;
const TIMEOUT_MS = 25_000;
const KEEP_OFFERS = 10;

export interface FareFlight {
  airline?: string;
  /** "6E5156", or "AI431 + AI812" with a connection. */
  flightNumbers: string[];
  origin: string;
  destination: string;
  /** Local times, "2026-12-12T07:40". */
  departAt?: string;
  arriveAt?: string;
  stops: number;
}

export interface FareOffer {
  /** Whole group, both ways, in `currency`. */
  total: number;
  currency: string;
  airline?: string;
  outbound: FareFlight;
  inbound?: FareFlight;
}

export interface FareSearch {
  origin: string;
  destination: string;
  departDate: string;
  returnDate?: string;
  adults: number;
}

interface DuffelSegment {
  departing_at?: string;
  arriving_at?: string;
  origin?: { iata_code?: string };
  destination?: { iata_code?: string };
  marketing_carrier?: { name?: string; iata_code?: string };
  marketing_carrier_flight_number?: string;
}

interface DuffelOffer {
  total_amount?: string;
  total_currency?: string;
  owner?: { name?: string };
  slices?: { segments?: DuffelSegment[] }[];
}

/** "2026-12-12T07:40:00" -> "2026-12-12T07:40" */
const minute = (time?: string) => time?.slice(0, 16);

function toFlight(segments: DuffelSegment[]): FareFlight | undefined {
  const first = segments[0];
  const last = segments.at(-1);
  if (!first || !last) return undefined;

  return {
    airline: first.marketing_carrier?.name,
    flightNumbers: segments.flatMap((s) =>
      s.marketing_carrier?.iata_code && s.marketing_carrier_flight_number
        ? [
            `${s.marketing_carrier.iata_code}${s.marketing_carrier_flight_number}`,
          ]
        : [],
    ),
    origin: first.origin?.iata_code ?? '',
    destination: last.destination?.iata_code ?? '',
    departAt: minute(first.departing_at),
    arriveAt: minute(last.arriving_at),
    stops: segments.length - 1,
  };
}

/** Duffel's offers as fares, cheapest first; malformed ones are dropped. */
export function toFareOffers(offers: DuffelOffer[]): FareOffer[] {
  return offers
    .flatMap((offer): FareOffer[] => {
      const total = Number(offer.total_amount);
      const outbound = toFlight(offer.slices?.[0]?.segments ?? []);
      if (!(total > 0) || !offer.total_currency || !outbound) return [];

      const inbound = toFlight(offer.slices?.[1]?.segments ?? []);
      return [
        {
          total,
          currency: offer.total_currency.toUpperCase(),
          airline: offer.owner?.name ?? outbound.airline,
          outbound,
          ...(inbound && { inbound }),
        },
      ];
    })
    .sort((a, b) => a.total - b.total)
    .slice(0, KEEP_OFFERS);
}

/** Whether live fares can be searched at all. */
export const liveFaresEnabled = () => Boolean(envValue('DUFFEL_ACCESS_TOKEN'));

/**
 * The cheapest offers for a return (or one-way) economy trip, at most one
 * connection. Null without a token or when the search fails; empty when
 * nothing is on sale.
 */
export async function searchFares(
  search: FareSearch,
): Promise<FareOffer[] | null> {
  const token = envValue('DUFFEL_ACCESS_TOKEN');
  if (!token) return null;

  const slices = [
    {
      origin: search.origin,
      destination: search.destination,
      departure_date: search.departDate,
    },
    ...(search.returnDate
      ? [
          {
            origin: search.destination,
            destination: search.origin,
            departure_date: search.returnDate,
          },
        ]
      : []),
  ];

  const url = new URL(DUFFEL_URL);
  url.searchParams.set('return_offers', 'true');
  url.searchParams.set('supplier_timeout', String(SUPPLIER_TIMEOUT_MS));

  try {
    const response = await fetch(url, {
      method: 'POST',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'Duffel-Version': 'v2',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        data: {
          slices,
          passengers: Array.from(
            { length: Math.max(1, search.adults) },
            () => ({ type: 'adult' }),
          ),
          cabin_class: 'economy',
          max_connections: 1,
        },
      }),
    });
    if (!response.ok) return null;

    const body = (await response.json()) as {
      data?: { offers?: DuffelOffer[] };
    };
    return toFareOffers(body.data?.offers ?? []);
  } catch {
    return null;
  }
}

/**
 * A fare range a careful traveler can plan on: the cheapest offer, and a
 * high end from the cheaper offers (the very cheapest seats sell first).
 */
export function fareRange(
  offers: FareOffer[],
): { low: number; high: number } | null {
  if (!offers.length) return null;
  const sorted = [...offers].sort((a, b) => a.total - b.total);
  const high = sorted[Math.min(sorted.length - 1, 3)];

  return { low: sorted[0].total, high: Math.max(high.total, sorted[0].total) };
}
