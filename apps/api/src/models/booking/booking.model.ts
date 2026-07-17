import { HydratedDocument, InferSchemaType, Schema } from 'mongoose';
import { applyBaseSchema } from '../../common/database';
import { MoneySchema } from '../../common/database/valueObject';
import { BookingSource, BookingStatus, BookingType } from './booking.enums';

const BookingSchema = new Schema(
  {
    tripId: {
      type: Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true,
    },

    travelerId: {
      type: Schema.Types.ObjectId,
      ref: 'Traveler',
      default: null,
      index: true,
    },

    activityId: {
      type: Schema.Types.ObjectId,
      ref: 'Activity',
      default: null,
      index: true,
    },

    tripStayId: {
      type: Schema.Types.ObjectId,
      ref: 'TripStay',
      default: null,
      index: true,
    },

    type: {
      type: String,
      enum: Object.values(BookingType),
      required: true,
      index: true,
    },

    status: {
      type: String,
      enum: Object.values(BookingStatus),
      default: BookingStatus.PENDING,
      required: true,
      index: true,
    },

    source: {
      type: String,
      enum: Object.values(BookingSource),
      default: BookingSource.USER,
      required: true,
    },

    providerName: {
      type: String,
      default: null,
      trim: true,
      maxlength: 150,
    },

    confirmationNumber: {
      type: String,
      default: null,
      trim: true,
      maxlength: 150,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    description: {
      type: String,
      default: null,
      trim: true,
      maxlength: 1000,
    },

    startAt: {
      type: Date,
      required: true,
      index: true,
    },

    endAt: {
      type: Date,
      default: null,
    },

    totalCost: {
      type: MoneySchema,
      required: true,
      default: {
        amount: 0,
        currency: 'USD',
      },
    },

    bookingUrl: {
      type: String,
      default: null,
      trim: true,
    },

    notes: {
      type: String,
      default: null,
      trim: true,
      maxlength: 1000,
    },
  },
  {
    collection: 'bookings',
  },
);

applyBaseSchema(BookingSchema);

BookingSchema.index({
  tripId: 1,
  startAt: 1,
});

BookingSchema.index({
  tripId: 1,
  type: 1,
});

BookingSchema.index({
  tripId: 1,
  status: 1,
});

export type Booking = InferSchemaType<typeof BookingSchema>;

export type BookingDocument = HydratedDocument<Booking>;

export { BookingSchema };
