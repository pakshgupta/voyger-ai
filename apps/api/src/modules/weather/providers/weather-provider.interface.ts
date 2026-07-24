import { WeatherDto } from '../dto/weather.dto';

export interface WeatherLocationInput {
  latitude: number;
  longitude: number;
  placeName: string;
  formattedAddress?: string;
  country?: string;
  state?: string;
  city?: string;
  timezone?: string;
}

export interface WeatherForecastInput extends WeatherLocationInput {
  date: Date;
}

export interface WeatherProvider {
  getCurrentWeather(input: WeatherLocationInput): Promise<WeatherDto>;
  getForecast(input: WeatherForecastInput): Promise<WeatherDto>;
  getForecastRange(
    input: WeatherLocationInput,
    start: Date,
    end: Date,
  ): Promise<WeatherDto[]>;
}
