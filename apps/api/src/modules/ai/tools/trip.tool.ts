import { Injectable } from '@nestjs/common';
import { TripService } from 'src/modules/trip/trip.service';
import { AITool } from './tool.interface';

export interface TripToolInput {
  action: 'list' | 'get';
  tripId?: string;
}

@Injectable()
export class TripTool implements AITool<TripToolInput, unknown> {
  readonly definition = {
    name: 'trip',

    description:
      'Reads the traveler trips and retrieves information about a specific trip.',
  };

  constructor(private readonly tripService: TripService) {}

  async execute(userId: string, input: TripToolInput): Promise<unknown> {
    switch (input.action) {
      case 'list':
        return this.tripService.findAll(userId);

      case 'get':
        if (!input.tripId) {
          throw new Error('tripId is required for the get action.');
        }

        return this.tripService.ensureTripOwner(input.tripId, userId);

      default:
        throw new Error(`Unsupported trip action: ${input.action as string}`);
    }
  }
}
