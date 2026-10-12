import { Types } from 'mongoose';
import type { Activity } from 'src/models/activity/activity.model';
import type { TripDay } from 'src/models/day/tripDay.model';
import type { TripStay } from 'src/models/stay/tripStay.model';
import type { Trip } from 'src/models/trip/trip.model';

type WithId<T> = Partial<T> & { _id: Types.ObjectId };

/** Fully-built, not-yet-persisted trip graph with pre-assigned ids. */
export interface TripPlanDocuments {
  trip: WithId<Trip>;
  stays: WithId<TripStay>[];
  days: WithId<TripDay>[];
  activities: WithId<Activity>[];
}
