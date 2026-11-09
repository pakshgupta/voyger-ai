import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TravelerSchema } from 'src/models/traveler/traveler.model';
import { ActivitySchema } from 'src/models/activity/activity.model';
import { TripDaySchema } from 'src/models/day/tripDay.model';
import { TripStaySchema } from 'src/models/stay/tripStay.model';
import { TripSchema } from 'src/models/trip/trip.model';
import { ReminderModule } from '../reminder/reminder.module';
import { TripAccessService } from './trip-access.service';
import { TripController } from './trip.controller';
import { TripRepository } from './trip.repository';
import { TripService } from './trip.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Trip', schema: TripSchema },
      { name: 'TripStay', schema: TripStaySchema },
      { name: 'TripDay', schema: TripDaySchema },
      { name: 'Activity', schema: ActivitySchema },
      { name: 'Traveler', schema: TravelerSchema },
    ]),
    ReminderModule,
  ],
  controllers: [TripController],
  providers: [TripService, TripRepository, TripAccessService],
  exports: [TripService, TripRepository, TripAccessService],
})
export class TripModule {}
