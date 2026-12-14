import { Module } from '@nestjs/common';
import { getConnectionToken, MongooseModule } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
import { ActivitySchema } from 'src/models/activity/activity.model';
import { TripDaySchema } from 'src/models/day/tripDay.model';
import { TripStaySchema } from 'src/models/stay/tripStay.model';
import { TripSchema } from 'src/models/trip/trip.model';
import { TripPlanContextSchema } from 'src/models/trip/tripPlanContext.model';
import { TravelerSchema } from 'src/models/traveler/traveler.model';
import { PlannerRunSchema } from 'src/models/planner/plannerRun.model';
import { RethinkProposalSchema } from 'src/models/planner/rethinkProposal.model';
import { MongoPlannerRunStore, PLANNER_RUNS } from './graph/planner-run.store';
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
import { createPlannerCheckpointer } from './graph/planner-checkpointer';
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
      { name: 'Traveler', schema: TravelerSchema },
      { name: 'PlannerRun', schema: PlannerRunSchema },
      { name: 'RethinkProposal', schema: RethinkProposalSchema },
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
    // Run leases, errors and refunds, shared by every API instance.
    { provide: PLANNER_RUNS, useClass: MongoPlannerRunStore },
    TripOptionsService,
    { provide: VENUE_LOCATOR, useClass: GeoapifyVenueLocator },
    // MongoDB: runs survive restarts and redeploys (see planner-checkpointer).
    {
      provide: PLANNER_CHECKPOINTER,
      inject: [getConnectionToken()],
      useFactory: (connection: Connection) =>
        createPlannerCheckpointer(connection),
    },
  ],
  exports: [TripPlanningService, ItineraryService],
})
export class TripPlanningModule {}
