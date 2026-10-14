import { Types } from 'mongoose';
import type { Activity } from 'src/models/activity/activity.model';
import type { TripDay } from 'src/models/day/tripDay.model';
import type { TripStay } from 'src/models/stay/tripStay.model';
import type { Trip } from 'src/models/trip/trip.model';
import type { TripPlanContext } from 'src/models/trip/tripPlanContext.model';
import type { PlanPicks } from './graph/plannerGraph.schema';
import type { TripOptions } from './options/trip-options.types';

type WithId<T> = Partial<T> & { _id: Types.ObjectId };

/** Fully-built, not-yet-persisted trip graph with pre-assigned ids. */
export interface TripPlanDocuments {
  trip: WithId<Trip>;
  stays: WithId<TripStay>[];
  days: WithId<TripDay>[];
  activities: WithId<Activity>[];
  /** What the plan was built from, so the saved trip can show it. */
  context?: WithId<TripPlanContext>;
}

/** A saved trip's planning context as clients receive it. */
export interface StoredPlanContext {
  currency: string;
  stay: { name: string; reason: string } | null;
  options: TripOptions | null;
  picks: PlanPicks | null;
}

/** The planning run's extras that are kept with a saved trip. */
export interface PlanContextInput {
  options: TripOptions | null;
  picks: PlanPicks | null;
}
