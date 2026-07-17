import { Types } from 'mongoose';
import { BaseEntity } from '../../common/database';

import { TravelerRole, TravelerStatus } from './traveler.enums';

export interface Traveler extends BaseEntity {
  tripId: Types.ObjectId;
  userId?: Types.ObjectId | null;
  preferredName: string;
  email?: string | null;
  phoneNumber?: string | null;
  avatarMediaId?: Types.ObjectId | null;
  role: TravelerRole;
  status: TravelerStatus;
}
