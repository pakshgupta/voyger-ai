import { Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';

import { WeatherProviderFactory } from './providers/weather-provider.factory';
import { WeatherRepository } from './weather.repository';

import { WeatherDto } from './dto/weather.dto';

@Injectable()
export class WeatherService {
  constructor(
    private readonly weatherRepository: WeatherRepository,
    private readonly weatherProviderFactory: WeatherProviderFactory,
  ) {}

  async getCurrentWeather(
    location: {
      placeId?: string;
      placeName: string;
      latitude: number;
      longitude: number;
      formattedAddress?: string;
      country?: string;
      state?: string;
      city?: string;
      timezone?: string;
    },

    tripId?: string,
    tripDayId?: string,
  ): Promise<WeatherDto> {
    const provider = this.weatherProviderFactory.getProvider();
    const weather = await provider.getCurrentWeather(location);

    await this.weatherRepository.create({
      ...weather,
      placeId: location.placeId ? new Types.ObjectId(location.placeId) : null,
      tripId: tripId ? new Types.ObjectId(tripId) : null,
      tripDayId: tripDayId ? new Types.ObjectId(tripDayId) : null,
      snapshotAt: new Date(),
    });

    return weather;
  }

  async getForecast(
    location: {
      placeId?: string;

      placeName: string;

      latitude: number;

      longitude: number;

      formattedAddress?: string;

      country?: string;

      state?: string;

      city?: string;

      timezone?: string;
    },

    date: Date,

    tripId?: string,

    tripDayId?: string,
  ): Promise<WeatherDto> {
    const provider = this.weatherProviderFactory.getProvider();

    const forecast = await provider.getForecast({
      ...location,

      date,
    });

    await this.weatherRepository.create({
      ...forecast,
      placeId: location.placeId ? new Types.ObjectId(location.placeId) : null,
      tripId: tripId ? new Types.ObjectId(tripId) : null,
      tripDayId: tripDayId ? new Types.ObjectId(tripDayId) : null,
      snapshotAt: new Date(),
    });

    return forecast;
  }

  async getTripWeather(tripId: string) {
    return this.weatherRepository.findTripWeather(tripId);
  }

  async getTripDayWeather(tripDayId: string) {
    return this.weatherRepository.findTripDayWeather(tripDayId);
  }

  async getLatestForecast(placeId: string, forecastFor: Date) {
    const weather = await this.weatherRepository.findLatestForecast(
      placeId,
      forecastFor,
    );

    if (!weather) {
      throw new NotFoundException('Weather not found.');
    }

    return weather;
  }

  async refreshForecast(
    location: {
      placeId?: string;

      placeName: string;

      latitude: number;

      longitude: number;

      formattedAddress?: string;

      country?: string;

      state?: string;

      city?: string;

      timezone?: string;
    },

    date: Date,
  ) {
    return this.getForecast(location, date);
  }
}
