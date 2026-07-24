export interface OpenWeatherWeather {
  id: number;
  main: string;
  description: string;
  icon: string;
}

export interface OpenWeatherMain {
  temp: number;
  feels_like: number;
  temp_min: number;
  temp_max: number;
  pressure: number;
  humidity: number;
}

export interface OpenWeatherWind {
  speed: number;
  deg: number;
  gust?: number;
}

export interface OpenWeatherClouds {
  all: number;
}

export interface OpenWeatherRain {
  '1h'?: number;
  '3h'?: number;
}

export interface OpenWeatherSnow {
  '1h'?: number;
  '3h'?: number;
}

export interface OpenWeatherSys {
  country?: string;
  sunrise: number;
  sunset: number;
  pod?: string;
}

export interface OpenWeatherCity {
  id: number;
  name: string;
  country: string;
  timezone: number;
  sunrise: number;
  sunset: number;
  coord: {
    lat: number;
    lon: number;
  };
}

export interface OpenWeatherCurrentResponse {
  coord: {
    lon: number;
    lat: number;
  };
  weather: OpenWeatherWeather[];
  base: string;
  main: OpenWeatherMain;
  visibility: number;
  wind: OpenWeatherWind;
  clouds: OpenWeatherClouds;
  rain?: OpenWeatherRain;
  snow?: OpenWeatherSnow;
  dt: number;
  sys: OpenWeatherSys;
  timezone: number;
  id: number;
  name: string;
  cod: number;
}

export interface OpenWeatherForecastItem {
  dt: number;
  main: OpenWeatherMain;
  weather: OpenWeatherWeather[];
  clouds: OpenWeatherClouds;
  wind: OpenWeatherWind;
  visibility: number;
  pop: number;
  rain?: OpenWeatherRain;
  snow?: OpenWeatherSnow;
  sys: OpenWeatherSys;
  dt_txt: string;
}

export interface OpenWeatherForecastResponse {
  cod: string;
  message: number;
  cnt: number;
  list: OpenWeatherForecastItem[];
  city: OpenWeatherCity;
}
