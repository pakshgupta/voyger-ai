import { Injectable } from '@nestjs/common';
import { FlightProviderRouter } from '../providers/flights/flight-provider.routes';
import { AITool } from './tool.interface';

export interface FlightToolInput {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string;
  adults?: number;
  currencyCode?: string;
  maxResults?: number;
}
@Injectable()
export class FlightTool implements AITool<FlightToolInput, unknown> {
  readonly definition = {
    name: 'flights',

    description:
      'Searches available flight data between two airports or cities for a specified travel date.',
  };

  constructor(private readonly flightProvider: FlightProviderRouter) {}

  execute(_userId: string, input: FlightToolInput) {
    return this.flightProvider.search(input);
  }
}
