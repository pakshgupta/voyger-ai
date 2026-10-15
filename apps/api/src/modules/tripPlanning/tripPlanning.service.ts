import { Injectable } from '@nestjs/common';
import { PlannerAgent } from '../ai/agents/planner/planner.agent';
import { TripRemindersService } from '../reminder/trip-reminders.service';
import type { DraftTripPlanInput } from './schema/draft-trip-plan.schema';
import type { ReviewTripPlanInput } from './schema/review-trip-plan.schema';
import { TripPlanFactory } from './tripPlan.factory';
import { TripPlanPersistence } from './tripPlan.persistence';
import type { PlanContextInput } from './tripPlan.types';

@Injectable()
export class TripPlanningService {
  constructor(
    private readonly plannerAgent: PlannerAgent,
    private readonly tripPlanFactory: TripPlanFactory,
    private readonly tripPlanPersistence: TripPlanPersistence,
    private readonly tripReminders: TripRemindersService,
  ) {}

  /** Generates an itinerary for the user to review. Nothing is persisted. */
  async draft(userId: string, input: DraftTripPlanInput) {
    const plan = await this.plannerAgent.execute(userId, input);
    return { request: input, plan };
  }

  /** Persists the reviewed (possibly edited) plan as a trip graph. */
  async review(
    userId: string,
    input: ReviewTripPlanInput,
    context?: PlanContextInput,
  ) {
    const documents = this.tripPlanFactory.build(userId, input, context);
    await this.tripPlanPersistence.save(documents);

    const { trip, stays, days, activities } = documents;

    // The trip is saved either way; Today retries if this schedules nothing.
    await this.tripReminders.scheduleForTrip(userId, trip._id.toString());

    return {
      tripId: trip._id.toString(),
      stayId: stays[0]._id.toString(),
      status: trip.status,
      totalDays: days.length,
      totalActivities: activities.length,
    };
  }
}
