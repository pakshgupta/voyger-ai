import { registerAs } from '@nestjs/config';

export default registerAs('openWeather', () => ({
  enabled: process.env.OPEN_WEATHER_ENABLED !== 'false',
  apiKey: process.env.OPEN_WEATHER_API_KEY,
  baseUrl:
    process.env.OPEN_WEATHER_BASE_URL ?? 'https://api.openweathermap.org',
  apiVersion: process.env.OPEN_WEATHER_API_VERSION ?? 'data/2.5',
  timeout: Number(process.env.OPEN_WEATHER_TIMEOUT ?? 10000),
}));
