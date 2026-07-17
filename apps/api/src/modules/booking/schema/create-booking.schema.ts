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

export const CreateBookingSchema = z
  .object({
    tripId: z.string().min(1),
    travelerId: z.string().optional(),
    activityId: z.string().optional(),
    tripStayId: z.string().optional(),
    type: z.nativeEnum(BookingType),
    status: z.nativeEnum(BookingStatus).default(BookingStatus.PENDING),
    source: z.nativeEnum(BookingSource).default(BookingSource.USER),
    providerName: z.string().trim().max(150).optional(),
    confirmationNumber: z.string().trim().max(150).optional(),
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().max(1000).optional(),
    startAt: z.coerce.date(),
    endAt: z.coerce.date().optional(),
    totalCost: MoneyInputSchema,
    bookingUrl: z.string().url().optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .refine((data) => !data.endAt || data.endAt >= data.startAt, {
    message: 'End date must be greater than or equal to start date',
    path: ['endAt'],
  });

export type CreateBookingInput = z.infer<typeof CreateBookingSchema>;
