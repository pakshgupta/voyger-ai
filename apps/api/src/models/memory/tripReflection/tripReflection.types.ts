import { Types } from 'mongoose';
import { BaseEntity } from '../../../common/database';

export interface TimelineEvent {
  day: number;
  title: string;
  description?: string | null;
}

export interface ReflectionItem {
  title: string;
  description?: string | null;
}

export interface TripReflection extends BaseEntity {
  userId: Types.ObjectId;
  tripId: Types.ObjectId;
  story: string;
  timeline: TimelineEvent[];
  highlights: ReflectionItem[];
  achievements: ReflectionItem[];
  lessons: ReflectionItem[];
  recommendations: ReflectionItem[];
  budgetSummary?: string | null;
  favoritePlaceIds: Types.ObjectId[];
  version: number;
}
