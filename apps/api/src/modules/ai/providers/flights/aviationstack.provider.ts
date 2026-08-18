/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

import {
  FlightProvider,
  FlightSearchRequest,
  FlightSearchResponse,
} from './flight-provider.interface';

@Injectable()
export class AviationstackProvider implements FlightProvider {
  private readonly client: AxiosInstance;
  private readonly apiKey: string;

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.getOrThrow<string>(
      'AVIATIONSTACK_API_KEY',
    );

    this.client = axios.create({
      baseURL: 'https://api.aviationstack.com/v1',

      timeout: 8000,
    });
  }

  async search(request: FlightSearchRequest): Promise<FlightSearchResponse> {
    try {
      const response = await this.client.get(
        '/flights',

        {
          params: {
            access_key: this.apiKey,
            dep_iata: request.origin,
            arr_iata: request.destination,
            flight_date: request.departureDate,
            limit: request.maxResults ?? 10,
          },
        },
      );

      return {
        provider: 'aviationstack',

        flights: (response.data.data ?? []).map((flight: any) => ({
          id: `${flight.flight?.iata ?? 'unknown'}-${flight.flight_date ?? request.departureDate}`,
          airline: flight.airline?.name,
          flightNumber: flight.flight?.iata,
          origin: flight.departure?.iata ?? request.origin,
          destination: flight.arrival?.iata ?? request.destination,
          departureAt: flight.departure?.scheduled,
          arrivalAt: flight.arrival?.scheduled,
          source: 'aviationstack',
          raw: flight,
        })),
      };
    } catch {
      throw new ServiceUnavailableException('Aviationstack provider failed.');
    }
  }
}
