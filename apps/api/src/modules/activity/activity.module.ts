import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ActivitySchema } from 'src/models/activity/activity.model';
import { TripDayModule } from '../tripDay/tripDay.module';
import { ActivityController } from './activity.controller';
import { ActivityRepository } from './activity.repository';
import { ActivityService } from './activity.service';

@Module({
  imports: [
    TripDayModule,

    MongooseModule.forFeature([
      {
        name: 'Activity',
        schema: ActivitySchema,
      },
    ]),
  ],

  controllers: [ActivityController],
  providers: [ActivityService, ActivityRepository],
  exports: [ActivityService, ActivityRepository],
})
export class ActivityModule {}
