import {
  WeatherCondition,
  WeatherProvider,
} from '../../../models/weather/weather.enums';

export interface WeatherDto {
  location: {
    placeName: string;
    formattedAddress?: string;
    latitude: number;
    longitude: number;
    country?: string;
    state?: string;
    city?: string;
    timezone?: string;
  };

  forecastFor: Date;
  temperature: number;
  feelsLike: number;
  minTemperature?: number;
  maxTemperature?: number;
  condition: WeatherCondition;
  description: string;
  icon?: string;
  humidity: number;
  windSpeed: number;
  windDirection?: number;
  visibility?: number;
  pressure?: number;
  uvIndex?: number;
  precipitationProbability?: number;
  sunrise?: Date;
  sunset?: Date;
  provider: WeatherProvider;
  rawResponse?: unknown;
}
