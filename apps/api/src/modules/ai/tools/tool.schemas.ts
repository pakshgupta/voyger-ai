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
