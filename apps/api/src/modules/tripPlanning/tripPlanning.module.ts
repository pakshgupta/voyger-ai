import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ActivitySchema } from 'src/models/activity/activity.model';
import { TripDaySchema } from 'src/models/day/tripDay.model';
import { TripStaySchema } from 'src/models/stay/tripStay.model';
import { TripSchema } from 'src/models/trip/trip.model';
import { AIModule } from '../ai/ai.module';
import { TripPlanFactory } from './tripPlan.factory';
import { TripPlanPersistence } from './tripPlan.persistence';
import { TripPlanningController } from './tripPlanning.controller';
import { TripPlanningService } from './tripPlanning.service';

@Module({
  imports: [
    AIModule,
    MongooseModule.forFeature([
      { name: 'Trip', schema: TripSchema },
      { name: 'TripStay', schema: TripStaySchema },
      { name: 'TripDay', schema: TripDaySchema },
      { name: 'Activity', schema: ActivitySchema },
    ]),
  ],
  controllers: [TripPlanningController],
  providers: [TripPlanningService, TripPlanFactory, TripPlanPersistence],
  exports: [TripPlanningService],
})
export class TripPlanningModule {}
