import { registerAs } from '@nestjs/config';

export default registerAs('amadeus', () => ({
  clientId: process.env.AMADEUS_CLIENT_ID,
  clientSecret: process.env.AMADEUS_CLIENT_SECRET,
  baseUrl: process.env.AMADEUS_BASE_URL ?? 'https://test.api.amadeus.com',
  timeout: Number(process.env.AMADEUS_TIMEOUT ?? 10000),
}));
