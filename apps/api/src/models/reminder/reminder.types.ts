import { Types } from 'mongoose';
import { BaseEntity } from '../../common/database';
import {
  ReminderStatus,
  ReminderTargetType,
  ReminderType,
} from './reminder.enums';

export interface Reminder extends BaseEntity {
  userId: Types.ObjectId;
  tripId?: Types.ObjectId | null;
  jobId?: string | null;
  type: ReminderType;
  targetType?: ReminderTargetType | null;
  targetId?: Types.ObjectId | null;
  event: string;
  description?: string | null;
  triggerAt: Date;
  status: ReminderStatus;
  completedAt?: Date | null;
}
