import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ActivitySchema } from '../../models/activity/activity.model';
import { TripDaySchema } from '../../models/day/tripDay.model';
import { TripStaySchema } from '../../models/stay/tripStay.model';
import { TravelerSchema } from '../../models/traveler/traveler.model';
import { TripSchema } from '../../models/trip/trip.model';
import { TripPlanContextSchema } from '../../models/trip/tripPlanContext.model';
import { ReminderModule } from '../reminder/reminder.module';
import { TodayController } from './today.controller';
import { TodayService } from './today.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Trip', schema: TripSchema },
      { name: 'TripStay', schema: TripStaySchema },
      { name: 'TripDay', schema: TripDaySchema },
      { name: 'Activity', schema: ActivitySchema },
      { name: 'TripPlanContext', schema: TripPlanContextSchema },
      { name: 'Traveler', schema: TravelerSchema },
    ]),
    ReminderModule,
  ],
  controllers: [TodayController],
  providers: [TodayService],
})
export class TodayModule {}
