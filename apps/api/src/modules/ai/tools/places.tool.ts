import { Injectable } from '@nestjs/common';
import { PlacesProviderRouter } from '../providers/places/places-provider.routes';
import { AITool } from './tool.interface';

export interface PlacesToolInput {
  query: string;
  latitude?: number;
  longitude?: number;
  radius?: number;
  type?: string;
  openNow?: boolean;
  maxResults?: number;
}

@Injectable()
export class PlacesTool implements AITool<PlacesToolInput, unknown> {
  readonly definition = {
    name: 'places',
    description:
      'Searches for real-world places, attractions, landmarks, restaurants, cafes, and other points of interest.',
  };

  constructor(private readonly placesProvider: PlacesProviderRouter) {}

  execute(_userId: string, input: PlacesToolInput) {
    return this.placesProvider.search(input);
  }
}
