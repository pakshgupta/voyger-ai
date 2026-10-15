import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TripSchema } from 'src/models/trip/trip.model';
import { ReminderModule } from '../reminder/reminder.module';
import { TripController } from './trip.controller';
import { TripRepository } from './trip.repository';
import { TripService } from './trip.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: 'Trip', schema: TripSchema }]),
    ReminderModule,
  ],
  controllers: [TripController],
  providers: [TripService, TripRepository],
  exports: [TripService, TripRepository],
})
export class TripModule {}
