import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ReminderSchema } from '../../models/reminder/reminder.model';
import { NotificationModule } from '../notification/notification.module';
import { ReminderProcessor } from './processor/reminder.processor';
import { ReminderController } from './reminder.controller';
import { ReminderRepository } from './reminder.repository';
import { ReminderService } from './reminder.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: 'Reminder',
        schema: ReminderSchema,
      },
    ]),
    NotificationModule,
  ],
  controllers: [ReminderController],
  providers: [ReminderRepository, ReminderService, ReminderProcessor],
  exports: [ReminderRepository, ReminderService],
})
export class ReminderModule {}
