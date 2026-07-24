import { Types } from 'mongoose';
import { BaseEntity } from '../../common/database';
import { WeatherCondition, WeatherProvider } from './weather.enums';

export interface WeatherSnapshot extends BaseEntity {
  userId?: Types.ObjectId | null;
  tripId?: Types.ObjectId | null;
  tripDayId?: Types.ObjectId | null;
  placeId?: Types.ObjectId | null;
  location: {
    placeName: string;
    formattedAddress?: string | null;
    latitude: number;
    longitude: number;
    country?: string | null;
    state?: string | null;
    city?: string | null;
    timezone?: string | null;
  };
  snapshotAt: Date;
  forecastFor: Date;
  temperature: number;
  feelsLike: number;
  minTemperature?: number | null;
  maxTemperature?: number | null;
  condition: WeatherCondition;
  description: string;
  icon?: string | null;
  humidity: number;
  windSpeed: number;
  windDirection?: number | null;
  visibility?: number | null;
  pressure?: number | null;
  uvIndex?: number | null;
  precipitationProbability?: number | null;
  sunrise?: Date | null;
  sunset?: Date | null;
  provider: WeatherProvider;
  rawResponse?: Record<string, unknown> | null;
}
