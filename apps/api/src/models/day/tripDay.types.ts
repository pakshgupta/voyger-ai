import { Types } from 'mongoose';
import { BaseEntity } from '../../common/database';
import { TripDayStatus } from './tripDay.enums';

export interface TripDay extends BaseEntity {
  stayId: Types.ObjectId;
  date: Date;
  dayNumber: number;
  title?: string | null;
  summary?: string | null;
  status: TripDayStatus;
  totalActivities: number;
  estimatedWalkingDistance: number;
  estimatedTravelTime: number;
  sortOrder: number;
  isFlexible: boolean;
}
