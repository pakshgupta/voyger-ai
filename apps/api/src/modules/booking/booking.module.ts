import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BookingSchema } from '../../models/booking/booking.model';
import { TripModule } from '../trip/trip.module';
import { BookingController } from './booking.controller';
import { BookingRepository } from './booking.repository';
import { BookingService } from './booking.service';

@Module({
  imports: [
    TripModule,
    MongooseModule.forFeature([
      {
        name: 'Booking',
        schema: BookingSchema,
      },
    ]),

    TripModule,
  ],
  controllers: [BookingController],
  providers: [BookingService, BookingRepository],
  exports: [BookingService, BookingRepository],
})
export class BookingModule {}
