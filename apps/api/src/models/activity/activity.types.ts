import { Types } from 'mongoose';

import { BaseEntity } from '../../common/database';
import { Money } from '../../common/database/valueObject';

import {
  ActivityCategory,
  ActivitySource,
  ActivityStatus,
  ActivityType,
} from './activity.enums';

export interface Activity extends BaseEntity {
  tripDayId: Types.ObjectId;
  placeId: Types.ObjectId;
  bookingId?: Types.ObjectId | null;
  title: string;
  description?: string | null;
  category: ActivityCategory;
  type: ActivityType;
  source: ActivitySource;
  status: ActivityStatus;
  startTime: Date;
  endTime: Date;
  estimatedDuration: number;
  estimatedCost: Money;
  isFlexible: boolean;
  isCompleted: boolean;
  coverMediaId?: Types.ObjectId | null;
  sortOrder: number;
}
