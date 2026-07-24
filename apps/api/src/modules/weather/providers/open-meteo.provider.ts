import { Injectable } from '@nestjs/common';
import { WeatherDto } from '../dto/weather.dto';
import {
  WeatherForecastInput,
  WeatherLocationInput,
  WeatherProvider,
} from './weather-provider.interface';

@Injectable()
export class OpenMeteoProvider implements WeatherProvider {
  async getCurrentWeather(input: WeatherLocationInput): Promise<WeatherDto> {
    throw new Error('Not implemented');
  }

  async getForecast(input: WeatherForecastInput): Promise<WeatherDto> {
    throw new Error('Not implemented');
  }

  async getForecastRange(
    input: WeatherLocationInput,
    start: Date,
    end: Date,
  ): Promise<WeatherDto[]> {
    throw new Error('Not implemented');
  }
}
