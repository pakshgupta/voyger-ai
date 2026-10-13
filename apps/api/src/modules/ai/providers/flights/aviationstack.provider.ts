import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance, isAxiosError } from 'axios';

import {
  FlightProvider,
  FlightResult,
  FlightSearchRequest,
  FlightSearchResponse,
} from './flight-provider.interface';
import { airportsFor } from './metro-airports';

interface FutureFlightRow {
  weekday?: string;
  departure?: { iataCode?: string; scheduledTime?: string };
  arrival?: { iataCode?: string; scheduledTime?: string };
  airline?: { name?: string; iataCode?: string };
  flight?: { iataNumber?: string; number?: string };
  /** Present when this row is a marketing duplicate of another airline's flight. */
  codeshared?: unknown;
}

interface FutureFlightsResponse {
  data?: FutureFlightRow[];
  pagination?: { total?: number; limit?: number; offset?: number };
}

/** The plan allows few requests per second, so scanning is capped. */
const PAGE_SIZE = 100;
const MAX_PAGES = 3;

/** "2026-11-20 05:00:00" -> "2026-11-20T05:00" */
const toIso = (time?: string) =>
  time?.replace(' ', 'T').replace(/:\d{2}(\.\d+)?$/, '');

/** The timetable lower-cases names: "air india" -> "Air India". */
const titleCase = (name?: string) =>
  name?.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());

/**
 * Scheduled flights from Aviationstack's `flightsFuture` timetable.
 *
 * It lists every departure/arrival of one airport on a date, with no route
 * filter and no fares, so we read the destination's arrivals and keep the ones
 * that start at the origin. These are non-stop schedules only.
 */
@Injectable()
export class AviationstackProvider implements FlightProvider {
  private readonly logger = new Logger(AviationstackProvider.name);
  private readonly client: AxiosInstance;
  private readonly apiKey: string;

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.getOrThrow<string>(
      'AVIATIONSTACK_API_KEY',
    );

    this.client = axios.create({
      baseURL: 'https://api.aviationstack.com/v1',
      timeout: 10000,
    });
  }

  async search(request: FlightSearchRequest): Promise<FlightSearchResponse> {
    const origin = request.origin.toUpperCase();
    const destination = request.destination.toUpperCase();
    // A metro code (LON) matches any of its airports; arrivals are read at
    // the destination's main airport.
    const origins = airportsFor(origin);
    const arrivalAirport = airportsFor(destination)[0];
    const wanted = request.maxResults ?? 10;
    const flights: FlightResult[] = [];

    try {
      for (let page = 0; page < MAX_PAGES; page++) {
        let body: FutureFlightsResponse;

        try {
          body = await this.fetchPage(
            arrivalAirport,
            request.departureDate,
            page * PAGE_SIZE,
          );
        } catch (error) {
          // Keep what earlier pages found; the plan is rate limited.
          if (page > 0 && flights.length > 0) break;

          throw error;
        }

        const rows = body.data ?? [];

        for (const row of rows) {
          if (row.codeshared) continue;
          const from = row.departure?.iataCode?.toUpperCase();

          if (!from || !origins.includes(from)) continue;

          flights.push(this.toFlight(row, from, arrivalAirport, request));
        }

        const total = body.pagination?.total ?? rows.length;

        if (
          flights.length >= wanted ||
          rows.length < PAGE_SIZE ||
          (page + 1) * PAGE_SIZE >= total
        ) {
          break;
        }
      }
    } catch (error) {
      throw new ServiceUnavailableException(this.describe(error));
    }

    return {
      provider: 'aviationstack',
      flights: flights
        .sort((a, b) =>
          (a.departureAt ?? '').localeCompare(b.departureAt ?? ''),
        )
        .slice(0, wanted),
    };
  }

  private async fetchPage(
    airport: string,
    date: string,
    offset: number,
  ): Promise<FutureFlightsResponse> {
    const response = await this.client.get<FutureFlightsResponse>(
      '/flightsFuture',
      {
        params: {
          access_key: this.apiKey,
          iataCode: airport,
          type: 'arrival',
          date,
          limit: PAGE_SIZE,
          offset,
        },
      },
    );

    return response.data;
  }

  private toFlight(
    row: FutureFlightRow,
    origin: string,
    destination: string,
    request: FlightSearchRequest,
  ): FlightResult {
    const number = row.flight?.iataNumber ?? row.flight?.number;
    const departureAt = toIso(row.departure?.scheduledTime);
    const arrivalAt = toIso(row.arrival?.scheduledTime);

    return {
      id: `${number ?? 'flight'}-${departureAt ?? request.departureDate}`,
      airline: titleCase(row.airline?.name),
      flightNumber: number?.toUpperCase(),
      origin,
      destination,
      departureAt,
      arrivalAt,
      stops: 0,
      source: 'aviationstack',
    };
  }

  /** A message that is safe to log: never includes the request URL or key. */
  private describe(error: unknown): string {
    if (isAxiosError(error)) {
      const apiError = (error.response?.data as { error?: { code?: string } })
        ?.error?.code;
      const detail = apiError ?? error.code ?? `HTTP ${error.response?.status}`;

      this.logger.warn(`Aviationstack request failed: ${detail}`);

      return `Aviationstack request failed (${detail}).`;
    }

    return 'Aviationstack request failed.';
  }
}
