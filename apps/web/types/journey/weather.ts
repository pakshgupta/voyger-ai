export type WeatherCondition =
  | "sunny"
  | "cloudy"
  | "rain"
  | "snow"
  | "storm"
  | "fog"
  | "windy";

export interface WeatherSnapshot {
  temperature: number;

  feelsLike: number;

  humidity: number;

  condition: WeatherCondition;

  icon: string;
}
