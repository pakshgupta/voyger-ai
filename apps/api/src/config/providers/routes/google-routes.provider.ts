/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { Injectable, ServiceUnavailableException } from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import axios, { AxiosInstance } from 'axios';

import {
  RouteResult,
  RouteSearchRequest,
  RoutesProvider,
} from './routes-provider.interface';

@Injectable()
export class GoogleRoutesProvider implements RoutesProvider {
  private readonly client: AxiosInstance;

  private readonly apiKey: string;

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.getOrThrow<string>('GOOGLE_MAPS_API_KEY');

    this.client = axios.create({
      baseURL: 'https://routes.googleapis.com',
      timeout: 10000,
    });
  }

  async calculateRoute(request: RouteSearchRequest): Promise<RouteResult> {
    try {
      const response = await this.client.post(
        '/directions/v2:computeRoutes',

        this.buildRequestBody(request),

        {
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': this.apiKey,
            'X-Goog-FieldMask': [
              'routes.distanceMeters',
              'routes.duration',
              'routes.polyline.encodedPolyline',
              'routes.optimizedIntermediateWaypointIndex',
              'routes.legs.distanceMeters',
              'routes.legs.duration',
            ].join(','),
          },
        },
      );

      const route = response.data.routes?.[0];

      if (!route) {
        throw new Error('Google Routes API returned no route.');
      }

      return {
        distanceMeters: route.distanceMeters ?? 0,
        durationSeconds: this.parseDuration(route.duration),
        duration: route.duration ?? '0s',
        polyline: route.polyline?.encodedPolyline,
        optimizedIntermediateWaypointIndices:
          route.optimizedIntermediateWaypointIndex,
        legs: route.legs?.map((leg: any) => ({
          distanceMeters: leg.distanceMeters ?? 0,
          durationSeconds: this.parseDuration(leg.duration),
        })),

        provider: 'google_routes',

        raw: route,
      };
    } catch {
      throw new ServiceUnavailableException('Google Routes provider failed.');
    }
  }

  private buildRequestBody(request: RouteSearchRequest) {
    return {
      origin: {
        location: {
          latLng: {
            latitude: request.origin.latitude,

            longitude: request.origin.longitude,
          },
        },
      },

      destination: {
        location: {
          latLng: {
            latitude: request.destination.latitude,

            longitude: request.destination.longitude,
          },
        },
      },

      intermediates: request.intermediates?.map((waypoint) => ({
        location: {
          latLng: {
            latitude: waypoint.latitude,

            longitude: waypoint.longitude,
          },
        },
      })),

      travelMode: request.travelMode ?? 'DRIVE',

      optimizeWaypointOrder: request.optimizeWaypoints ?? false,

      ...(request.departureTime && {
        departureTime: request.departureTime,
      }),

      ...(request.arrivalTime && {
        arrivalTime: request.arrivalTime,
      }),
    };
  }

  private parseDuration(duration?: string): number {
    if (!duration) {
      return 0;
    }

    const match = duration.match(/^([\d.]+)s$/);

    if (!match) {
      return 0;
    }

    return Math.round(Number(match[1]));
  }
}
