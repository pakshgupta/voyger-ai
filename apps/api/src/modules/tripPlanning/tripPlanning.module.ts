import { Module } from '@nestjs/common';
import { MemorySaver } from '@langchain/langgraph';
import { MongooseModule } from '@nestjs/mongoose';
import { ActivitySchema } from 'src/models/activity/activity.model';
import { TripDaySchema } from 'src/models/day/tripDay.model';
import { TripStaySchema } from 'src/models/stay/tripStay.model';
import { TripSchema } from 'src/models/trip/trip.model';
import { TripPlanContextSchema } from 'src/models/trip/tripPlanContext.model';
import { AIModule } from '../ai/ai.module';
import { ReminderModule } from '../reminder/reminder.module';
import {
  PLANNER_CHECKPOINTER,
  PlannerGraphService,
} from './graph/plannerGraph.service';
import { CurrencyController } from './currency.controller';
import { DayPlanController } from './dayPlan.controller';
import { DayPlanService } from './dayPlan.service';
import { ItineraryController } from './itinerary.controller';
import { ItineraryService } from './itinerary.service';
import { PlaceSuggestController } from './placeSuggest.controller';
import { TripOptionsService } from './options/trip-options.service';
import { GeoapifyVenueLocator, VENUE_LOCATOR } from './options/venue-locator';
import { TripPlanFactory } from './tripPlan.factory';
import { TripPlanPersistence } from './tripPlan.persistence';
import { TripPlanningController } from './tripPlanning.controller';
import { TripPlanningService } from './tripPlanning.service';

@Module({
  imports: [
    AIModule,
    ReminderModule,
    MongooseModule.forFeature([
      { name: 'Trip', schema: TripSchema },
      { name: 'TripStay', schema: TripStaySchema },
      { name: 'TripDay', schema: TripDaySchema },
      { name: 'Activity', schema: ActivitySchema },
      { name: 'TripPlanContext', schema: TripPlanContextSchema },
    ]),
  ],
  controllers: [
    TripPlanningController,
    ItineraryController,
    DayPlanController,
    PlaceSuggestController,
    CurrencyController,
  ],
  providers: [
    TripPlanningService,
    ItineraryService,
    DayPlanService,
    TripPlanFactory,
    TripPlanPersistence,
    PlannerGraphService,
    TripOptionsService,
    { provide: VENUE_LOCATOR, useClass: GeoapifyVenueLocator },
    // In-memory: runs do not survive restarts or span instances.
    { provide: PLANNER_CHECKPOINTER, useFactory: () => new MemorySaver() },
  ],
  exports: [TripPlanningService, ItineraryService],
})
export class TripPlanningModule {}
