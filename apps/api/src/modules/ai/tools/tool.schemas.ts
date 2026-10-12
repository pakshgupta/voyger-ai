import { z } from 'zod';

export const RoutesToolInputSchema = z.object({
  origin: z.object({
    latitude: z.number(),
    longitude: z.number(),
  }),

  destination: z.object({
    latitude: z.number(),
    longitude: z.number(),
  }),

  intermediates: z
    .array(
      z.object({
        latitude: z.number(),
        longitude: z.number(),
      }),
    )
    .optional(),

  travelMode: z
    .enum(['DRIVE', 'BICYCLE', 'WALK', 'TWO_WHEELER', 'TRANSIT'])
    .optional(),

  optimizeWaypoints: z.boolean().optional(),
  departureTime: z.string().optional(),
  arrivalTime: z.string().optional(),
});

export const HotelToolInputSchema = z.object({
  cityCode: z.string().trim().min(1).optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  checkInDate: z.string().min(1),
  checkOutDate: z.string().min(1),
  adults: z.number().int().positive().optional(),
  roomQuantity: z.number().int().positive().optional(),
  radius: z.number().positive().optional(),
  radiusUnit: z.enum(['KM', 'MILE']).optional(),
  ratings: z.array(z.number()).optional(),
  amenities: z.array(z.string()).optional(),
  hotelIds: z.array(z.string()).optional(),
  maxResults: z.number().int().positive().max(20).optional(),
});

export const RestaurantToolInputSchema = z.object({
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  query: z.string().trim().optional(),
  radius: z.number().positive().optional(),
  cuisine: z.array(z.string()).optional(),
  priceLevels: z.array(z.number().int().min(0).max(4)).optional(),
  minRating: z.number().min(0).max(5).optional(),
  openNow: z.boolean().optional(),
  maxResults: z.number().int().positive().max(20).optional(),
});

export const MemoryToolInputSchema = z.object({
  type: z.enum(['working', 'episodic', 'semantic', 'procedural']).optional(),
});

export const TripToolInputSchema = z.object({
  action: z.enum(['list', 'get']),
  tripId: z.string().trim().min(1).optional(),
});

export const ActivityToolInputSchema = z.object({
  tripDayId: z.string().trim().min(1),
});

export const BudgetToolInputSchema = z.object({
  tripId: z.string().trim().min(1),
});

export const WeatherToolInputSchema = z.object({
  action: z.enum(['current', 'forecast']),
  placeId: z.string().optional(),
  placeName: z.string().trim().min(1),
  latitude: z.number(),
  longitude: z.number(),
  formattedAddress: z.string().optional(),
  country: z.string().optional(),
  state: z.string().optional(),
  city: z.string().optional(),
  timezone: z.string().optional(),
  date: z.string().optional().describe('ISO date, required for forecasts.'),
  tripId: z.string().optional(),
  tripDayId: z.string().optional(),
});

export const PlacesToolInputSchema = z.object({
  query: z.string().trim().min(1),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  radius: z.number().positive().optional(),
  type: z.string().optional(),
  openNow: z.boolean().optional(),
  maxResults: z.number().int().positive().max(20).optional(),
});

export const FlightToolInputSchema = z.object({
  origin: z.string().trim().min(1).describe('IATA airport or city code.'),
  destination: z.string().trim().min(1).describe('IATA airport or city code.'),
  departureDate: z.string().min(1).describe('ISO date, YYYY-MM-DD.'),
  returnDate: z.string().optional().describe('ISO date, YYYY-MM-DD.'),
  adults: z.number().int().positive().optional(),
  currencyCode: z.string().optional(),
  maxResults: z.number().int().positive().max(20).optional(),
});

export const CurrencyToolInputSchema = z.object({
  action: z.enum(['rates', 'convert']),
  base: z.string().optional(),
  symbols: z.array(z.string()).optional(),
  amount: z.number().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});
