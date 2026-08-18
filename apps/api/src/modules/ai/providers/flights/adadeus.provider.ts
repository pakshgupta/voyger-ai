/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Injectable, ServiceUnavailableException } from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import axios, { AxiosInstance } from 'axios';

import {
  FlightProvider,
  FlightSearchRequest,
  FlightSearchResponse,
} from './flight-provider.interface';

@Injectable()
export class AmadeusProvider implements FlightProvider {
  private readonly client: AxiosInstance;

  private readonly clientId: string;

  private readonly clientSecret: string;

  private accessToken?: string;

  private tokenExpiresAt = 0;

  constructor(private readonly configService: ConfigService) {
    this.clientId = this.configService.getOrThrow<string>('AMADEUS_CLIENT_ID');

    this.clientSecret = this.configService.getOrThrow<string>(
      'AMADEUS_CLIENT_SECRET',
    );

    this.client = axios.create({
      baseURL:
        this.configService.get<string>('AMADEUS_BASE_URL') ??
        'https://test.api.amadeus.com',

      timeout: 10000,
    });
  }

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiresAt) {
      return this.accessToken;
    }

    const response = await this.client.post(
      '/v1/security/oauth2/token',

      new URLSearchParams({
        grant_type: 'client_credentials',

        client_id: this.clientId,

        client_secret: this.clientSecret,
      }).toString(),

      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      },
    );

    this.accessToken = response.data.access_token;

    this.tokenExpiresAt = Date.now() + (response.data.expires_in - 60) * 1000;

    return this.accessToken!;
  }

  async search(request: FlightSearchRequest): Promise<FlightSearchResponse> {
    try {
      const token = await this.getAccessToken();

      const response = await this.client.get(
        '/v2/shopping/flight-offers',

        {
          headers: {
            Authorization: `Bearer ${token}`,
          },

          params: {
            originLocationCode: request.origin,

            destinationLocationCode: request.destination,

            departureDate: request.departureDate,

            ...(request.returnDate && {
              returnDate: request.returnDate,
            }),

            adults: request.adults ?? 1,

            currencyCode: request.currencyCode ?? 'EUR',

            max: request.maxResults ?? 10,
          },
        },
      );

      return {
        provider: 'amadeus',

        flights: (response.data.data ?? []).map((offer: any) => {
          const itinerary = offer.itineraries?.[0];
          const segment = itinerary?.segments?.[0];
          return {
            id: offer.id,
            airline: segment?.carrierCode,
            flightNumber: segment
              ? `${segment.carrierCode}${segment.number}`
              : undefined,
            origin: segment?.departure?.iataCode ?? request.origin,
            destination: segment?.arrival?.iataCode ?? request.destination,
            departureAt: segment?.departure?.at,
            arrivalAt: segment?.arrival?.at,
            duration: itinerary?.duration,
            stops: itinerary?.segments?.length
              ? itinerary.segments.length - 1
              : 0,
            price: Number(offer.price?.grandTotal),
            currency: offer.price?.currency,
            source: 'amadeus',
            raw: offer,
          };
        }),
      };
    } catch {
      throw new ServiceUnavailableException('Amadeus provider failed.');
    }
  }
}
