import { z } from 'zod';

import {
  BookingSource,
  BookingStatus,
  BookingType,
} from '../../../models/booking/booking.enums';

const MoneyInputSchema = z.object({
  amount: z.number().min(0),
  currency: z.string().trim().length(3).toUpperCase(),
});

export const UpdateBookingSchema = z.object({
  travelerId: z.string().nullable().optional(),
  activityId: z.string().nullable().optional(),
  tripStayId: z.string().nullable().optional(),
  type: z.nativeEnum(BookingType).optional(),
  status: z.nativeEnum(BookingStatus).optional(),
  source: z.nativeEnum(BookingSource).optional(),
  providerName: z.string().trim().max(150).nullable().optional(),
  confirmationNumber: z.string().trim().max(150).nullable().optional(),
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  startAt: z.coerce.date().optional(),
  endAt: z.coerce.date().nullable().optional(),
  totalCost: MoneyInputSchema.optional(),
  bookingUrl: z.string().url().nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
});

export type UpdateBookingInput = z.infer<typeof UpdateBookingSchema>;
