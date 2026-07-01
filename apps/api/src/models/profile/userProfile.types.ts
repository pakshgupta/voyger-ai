import { Types } from "mongoose";
import { BaseEntity } from "../../common/database";

export interface UserProfile extends BaseEntity {
  userId: Types.ObjectId;
  preferredName: string;
  avatarMediaId?: Types.ObjectId | null;
  bio?: string | null;
  countryCode: string;
  timezone: string;
  locale: string;
}
