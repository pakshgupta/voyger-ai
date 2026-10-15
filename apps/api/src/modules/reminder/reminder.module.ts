import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ActivitySchema } from '../../models/activity/activity.model';
import { TripDaySchema } from '../../models/day/tripDay.model';
import { ReminderSchema } from '../../models/reminder/reminder.model';
import { TripStaySchema } from '../../models/stay/tripStay.model';
import { TripSchema } from '../../models/trip/trip.model';
import { NotificationModule } from '../notification/notification.module';
import { ReminderProcessor } from './processor/reminder.processor';
import { ReminderController } from './reminder.controller';
import { ReminderRepository } from './reminder.repository';
import { ReminderService } from './reminder.service';
import { TripRemindersService } from './trip-reminders.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Reminder', schema: ReminderSchema },
      { name: 'Trip', schema: TripSchema },
      { name: 'TripStay', schema: TripStaySchema },
      { name: 'TripDay', schema: TripDaySchema },
      { name: 'Activity', schema: ActivitySchema },
    ]),
    NotificationModule,
  ],
  controllers: [ReminderController],
  providers: [
    ReminderRepository,
    ReminderService,
    TripRemindersService,
    ReminderProcessor,
  ],
  exports: [ReminderRepository, ReminderService, TripRemindersService],
})
export class ReminderModule {}
