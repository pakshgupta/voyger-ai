import { Injectable } from '@nestjs/common';
import { ExternalProvider } from 'src/providers/base/external-provider';
import { HttpClientService } from '../../../common/http';
import { ProviderConfigService } from '../../../config';
import {
  WeatherCondition,
  WeatherProvider as WeatherProviderEnum,
} from '../../../models/weather/weather.enums';
import { WeatherDto } from '../dto/weather.dto';
import {
  OpenWeatherCurrentResponse,
  OpenWeatherForecastItem,
  OpenWeatherForecastResponse,
} from '../types';
import {
  WeatherForecastInput,
  WeatherLocationInput,
  WeatherProvider,
} from './weather-provider.interface';

@Injectable()
export class OpenWeatherProvider
  extends ExternalProvider
  implements WeatherProvider
{
  constructor(
    http: HttpClientService,
    private readonly config: ProviderConfigService,
  ) {
    super(http);
  }

  async getCurrentWeather(input: WeatherLocationInput): Promise<WeatherDto> {
    const weatherConfig = this.config.weather;

    const response = await this.get<OpenWeatherCurrentResponse>(
      `${weatherConfig.baseUrl}/${weatherConfig.apiVersion}/weather`,
      {
        params: {
          lat: input.latitude,
          lon: input.longitude,
          appid: weatherConfig.apiKey,
          units: 'metric',
        },
      },
    );

    return this.mapCurrentWeather(response.data, input);
  }

  async getForecast(input: WeatherForecastInput): Promise<WeatherDto> {
    const weatherConfig = this.config.weather;

    const response = await this.get<OpenWeatherForecastResponse>(
      `${weatherConfig.baseUrl}/${weatherConfig.apiVersion}/forecast`,
      {
        params: {
          lat: input.latitude,
          lon: input.longitude,
          appid: weatherConfig.apiKey,
          units: 'metric',
        },
      },
    );

    const targetDate = input.date.toISOString().split('T')[0];

    const forecast = response.data.list.find((item) =>
      item.dt_txt.startsWith(targetDate),
    );

    if (!forecast) {
      throw new Error('Forecast not found');
    }

    return this.mapForecast(forecast, input);
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async getForecastRange(): Promise<WeatherDto[]> {
    throw new Error('Not implemented');
  }

  private mapCurrentWeather(
    weather: OpenWeatherCurrentResponse,
    location: WeatherLocationInput,
  ): WeatherDto {
    return {
      location: {
        placeName: location.placeName,
        latitude: location.latitude,
        longitude: location.longitude,
      },

      forecastFor: new Date(),
      temperature: weather.main.temp,
      feelsLike: weather.main.feels_like,
      minTemperature: weather.main.temp_min,
      maxTemperature: weather.main.temp_max,
      humidity: weather.main.humidity,
      pressure: weather.main.pressure,
      visibility: weather.visibility,
      windSpeed: weather.wind.speed,
      windDirection: weather.wind.deg,
      condition: this.mapCondition(weather.weather[0].main),
      description: weather.weather[0].description,
      icon: weather.weather[0].icon,
      sunrise: new Date(weather.sys.sunrise * 1000),
      sunset: new Date(weather.sys.sunset * 1000),
      provider: WeatherProviderEnum.OPEN_WEATHER,
      rawResponse: weather,
    };
  }

  private mapForecast(
    forecast: OpenWeatherForecastItem,
    location: WeatherLocationInput,
  ): WeatherDto {
    return {
      location: {
        placeName: location.placeName,
        latitude: location.latitude,
        longitude: location.longitude,
      },

      forecastFor: new Date(forecast.dt_txt),
      temperature: forecast.main.temp,
      feelsLike: forecast.main.feels_like,
      minTemperature: forecast.main.temp_min,
      maxTemperature: forecast.main.temp_max,
      humidity: forecast.main.humidity,
      pressure: forecast.main.pressure,
      visibility: forecast.visibility,
      windSpeed: forecast.wind.speed,
      windDirection: forecast.wind.deg,
      precipitationProbability: forecast.pop * 100,
      condition: this.mapCondition(forecast.weather[0].main),
      description: forecast.weather[0].description,
      icon: forecast.weather[0].icon,
      provider: WeatherProviderEnum.OPEN_WEATHER,
      rawResponse: forecast,
    };
  }

  private mapCondition(condition: string): WeatherCondition {
    switch (condition.toLowerCase()) {
      case 'clear':
        return WeatherCondition.CLEAR;

      case 'clouds':
        return WeatherCondition.CLOUDS;

      case 'rain':
        return WeatherCondition.RAIN;

      case 'snow':
        return WeatherCondition.SNOW;

      case 'drizzle':
        return WeatherCondition.DRIZZLE;

      case 'mist':
        return WeatherCondition.MIST;

      case 'fog':
        return WeatherCondition.FOG;

      case 'thunderstorm':
        return WeatherCondition.THUNDERSTORM;

      default:
        return WeatherCondition.UNKNOWN;
    }
  }
}
