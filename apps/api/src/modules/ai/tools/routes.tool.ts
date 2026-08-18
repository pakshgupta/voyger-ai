import { Inject, Injectable } from '@nestjs/common';

import type { RoutesProvider } from 'src/config/providers/routes/routes-provider.interface';
import { RouteTravelMode } from 'src/config/providers/routes/routes-provider.interface';
import { ROUTES_PROVIDER } from '../providers/provider.tokens';

import { AITool } from './tool.interface';

export interface RoutesToolInput {
  origin: {
    latitude: number;
    longitude: number;
  };

  destination: {
    latitude: number;
    longitude: number;
  };

  intermediates?: Array<{
    latitude: number;
    longitude: number;
  }>;

  travelMode?: RouteTravelMode;

  optimizeWaypoints?: boolean;

  departureTime?: string;

  arrivalTime?: string;
}

@Injectable()
export class RoutesTool implements AITool<RoutesToolInput, unknown> {
  readonly definition = {
    name: 'routes',

    description:
      'Calculates real-world travel distance, travel time, and routes between locations. Can also optimize the order of multiple stops.',
  };

  constructor(
    @Inject(ROUTES_PROVIDER)
    private readonly routesProvider: RoutesProvider,
  ) {}

  execute(_userId: string, input: RoutesToolInput) {
    return this.routesProvider.calculateRoute(input);
  }
}
