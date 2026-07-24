import { registerAs } from '@nestjs/config';

export default registerAs('google', () => ({
  apiKey: process.env.GOOGLE_API_KEY,
  mapsBaseUrl:
    process.env.GOOGLE_MAPS_BASE_URL ?? 'https://maps.googleapis.com',
  placesBaseUrl:
    process.env.GOOGLE_PLACES_BASE_URL ?? 'https://places.googleapis.com',
  geocodingBaseUrl:
    process.env.GOOGLE_GEOCODE_BASE_URL ?? 'https://maps.googleapis.com',
  timeout: Number(process.env.GOOGLE_TIMEOUT ?? 10000),
}));
