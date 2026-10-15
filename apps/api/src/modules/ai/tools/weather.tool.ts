import { Injectable } from '@nestjs/common';
import { WeatherService } from 'src/modules/weather/weather.service';
import { AITool } from './tool.interface';

export interface WeatherToolInput {
  action: 'current' | 'forecast';
  placeId?: string;
  placeName: string;
  latitude: number;
  longitude: number;
  formattedAddress?: string;
  country?: string;
  state?: string;
  city?: string;
  timezone?: string;
  date?: string;
  tripId?: string;
  tripDayId?: string;
}

@Injectable()
export class WeatherTool implements AITool<WeatherToolInput, unknown> {
  readonly definition = {
    name: 'weather',
    description:
      'Gets current weather or a weather forecast for a travel destination.',
  };

  constructor(private readonly weatherService: WeatherService) {}

  async execute(_userId: string, input: WeatherToolInput): Promise<unknown> {
    const location = {
      placeId: input.placeId,
      placeName: input.placeName,
      latitude: input.latitude,
      longitude: input.longitude,
      formattedAddress: input.formattedAddress,
      country: input.country,
      state: input.state,
      city: input.city,
      timezone: input.timezone,
    };

    // Trip ids from the model are never trusted: the tool only looks the
    // weather up and doesn't link what it stores to any trip.
    if (input.action === 'current') {
      return this.weatherService.getCurrentWeather(location);
    }

    if (!input.date) {
      throw new Error('date is required for a weather forecast.');
    }

    return this.weatherService.getForecast(location, new Date(input.date));
  }
}
